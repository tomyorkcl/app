// app.js — the controller. Owns state, wires up events, and renders views.
// Every other file is a pure module (icons, state calculations, storage I/O, templates, AI call).

import { icon } from './icons.js';
import { emptyData, uid, totals } from './state.js';
import { loadData, saveData as persistData, loadChat, saveChat as persistChat } from './storage.js';
import { viewOnboarding, viewHome, viewDebts, viewBudget, viewSavings, viewChat, renderModal, bottomNav } from './views.js';
import { fetchAIResponse } from './chat.js';

let state = {
  route: 'home',
  data: null,
  chat: [],
  loading: true,
  modal: null,
  toast: null,
  sending: false,
  saveStatus: 'idle',      // 'idle' | 'saving' | 'saved'
  onboardStep: 1,
  _keepScroll: false,
};

let saveStatusTimer = null;

/* ---------------- Boot ---------------- */
async function loadAll() {
  state.data = await loadData(emptyData);
  state.chat = await loadChat();
  state.loading = false;
  render();
}

/* ---------------- Auto-save ---------------- */
async function autoSave() {
  state.saveStatus = 'saving';
  render();
  const ok = await persistData(state.data);
  state.saveStatus = ok ? 'saved' : 'idle';
  render();
  clearTimeout(saveStatusTimer);
  saveStatusTimer = setTimeout(() => { state.saveStatus = 'idle'; render(); }, 2000);
}

async function saveChatNow() {
  state.chat = await persistChat(state.chat);
}

function showToast(msg) {
  state.toast = msg;
  render();
  setTimeout(() => { state.toast = null; render(); }, 2600);
}

/* ---------------- Render ---------------- */
function render() {
  const root = document.getElementById('root');
  if (state.loading) {
    root.innerHTML = `<div class="app-shell"><div class="loader-screen"><div class="spinner"></div><div>Cargando tu bienestar financiero…</div></div></div>`;
    return;
  }

  if (!state.data.onboarded) {
    root.innerHTML = `<div class="app-shell">${viewOnboarding(state)}${state.modal ? renderModal(state) : ''}</div>`;
    attachHandlers();
    return;
  }

  let body = '';
  if (state.route === 'home') body = viewHome(state);
  else if (state.route === 'debts') body = viewDebts(state);
  else if (state.route === 'budget') body = viewBudget(state);
  else if (state.route === 'savings') body = viewSavings(state);
  else if (state.route === 'ia') body = viewChat(state);

  root.innerHTML = `
    <div class="app-shell">
      <div class="app-main" id="scrollArea">${body}</div>
      ${bottomNav(state)}
      ${state.modal ? renderModal(state) : ''}
      ${state.toast ? `<div class="toast">${state.toast}</div>` : ''}
    </div>
  `;
  attachHandlers();
  const sa = document.getElementById('scrollArea');
  if (sa && state._keepScroll) { sa.scrollTop = sa.scrollHeight; state._keepScroll = false; }
}

/* ---------------- Events ---------------- */
function attachHandlers() {
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => { state.route = el.getAttribute('data-nav'); state.modal = null; render(); });
  });
  const modalSheet = document.querySelector('[data-stop]');
  if (modalSheet) modalSheet.addEventListener('click', e => e.stopPropagation());
  const backdrop = document.querySelector('[data-act="backdrop"]');
  if (backdrop) backdrop.addEventListener('click', () => { state.modal = null; render(); });

  document.querySelectorAll('[data-act]').forEach(el => {
    const act = el.getAttribute('data-act');
    if (act === 'backdrop') return;
    el.addEventListener('click', () => handleAction(act, el));
  });
  document.querySelectorAll('[data-picker="icon"]').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('[data-picker="icon"]').forEach(o => o.classList.remove('active'));
      el.classList.add('active');
      const target = document.querySelector('[data-act="saveCat"],[data-act="saveGoal"]');
      if (target) target.setAttribute('data-icon', el.getAttribute('data-val'));
    });
  });
  document.querySelectorAll('[data-picker="cat"]').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('[data-picker="cat"]').forEach(o => o.classList.remove('active'));
      el.classList.add('active');
    });
  });
  const chatInput = document.getElementById('chatInput');
  if (chatInput) chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMessage(); });
}

function handleAction(act, el) {
  /* Onboarding */
  if (act === 'obNext1') {
    const name = document.getElementById('ob_name').value.trim();
    state.data.name = name;
    state.onboardStep = 2; render(); return;
  }
  if (act === 'obNext2') {
    const income = Number(document.getElementById('ob_income').value) || 0;
    state.data.income = income;
    state.onboardStep = 3; render(); return;
  }
  if (act === 'obBack') { state.onboardStep = Math.max(1, state.onboardStep - 1); render(); return; }
  if (act === 'obFinish') {
    state.data.onboarded = true;
    autoSave();
    state.route = 'home';
    render();
    return;
  }

  /* Navigation / modal open-close */
  if (act === 'openAdd') { state.modal = { type: 'chooseType' }; render(); return; }
  if (act === 'closeModal') { state.modal = null; render(); return; }
  if (act === 'addType') { state.modal = { type: el.getAttribute('data-type'), payload: {} }; render(); return; }

  if (act === 'editDebt') {
    const d = state.data.debts.find(x => x.id === el.getAttribute('data-id'));
    state.modal = { type: 'debt', payload: d }; render(); return;
  }
  if (act === 'editCat') {
    const c = state.data.budgetCategories.find(x => x.id === el.getAttribute('data-id'));
    state.modal = { type: 'cat', payload: c }; render(); return;
  }
  if (act === 'editGoal') {
    const g = state.data.savingsGoals.find(x => x.id === el.getAttribute('data-id'));
    state.modal = { type: 'goal', payload: g }; render(); return;
  }
  if (act === 'contribute') {
    const g = state.data.savingsGoals.find(x => x.id === el.getAttribute('data-id'));
    state.modal = { type: 'contribute', payload: g }; render(); return;
  }
  if (act === 'quickCat') {
    state.modal = { type: 'quickCat', payload: { icon: el.getAttribute('data-icon'), label: el.getAttribute('data-label') } };
    render(); return;
  }

  /* Transactions (ingreso / gasto) */
  if (act === 'saveTx') {
    const kind = el.getAttribute('data-kind');
    const amount = Number(document.getElementById('f_amount').value) || 0;
    const date = document.getElementById('f_date').value || new Date().toISOString().slice(0, 10);
    const note = document.getElementById('f_note') ? document.getElementById('f_note').value.trim() : '';
    if (amount <= 0) { showToast('Ingresa un monto válido'); return; }
    let categoryId = null;
    if (kind === 'expense') {
      const picked = document.querySelector('[data-picker="cat"].active');
      if (!picked) { showToast('Elige una categoría'); return; }
      categoryId = picked.getAttribute('data-val');
    }
    state.data.transactions.push({ id: uid(), type: kind, amount, date, note, categoryId });
    autoSave(); state.modal = null; render();
    showToast(kind === 'income' ? 'Ingreso registrado' : 'Gasto registrado');
    return;
  }
  if (act === 'deleteTx') {
    state.data.transactions = state.data.transactions.filter(x => x.id !== el.getAttribute('data-id'));
    autoSave(); render(); showToast('Movimiento eliminado'); return;
  }

  /* Income base */
  if (act === 'saveIncome') {
    state.data.income = Number(document.getElementById('f_income').value) || 0;
    autoSave(); state.modal = null; render(); showToast('Ingreso mensual actualizado'); return;
  }

  /* Categories */
  if (act === 'saveQuickCat') {
    const budget = 0;
    state.data.budgetCategories.push({ id: uid(), name: el.getAttribute('data-label'), icon: el.getAttribute('data-icon'), budget });
    autoSave(); state.modal = null; state.route = 'budget'; render(); showToast('Categoría agregada'); return;
  }
  if (act === 'saveCat') {
    const id = el.getAttribute('data-id');
    const name = document.getElementById('f_name').value.trim() || 'Categoría';
    const budget = Number(document.getElementById('f_budget').value) || 0;
    const iconv = el.getAttribute('data-icon');
    if (id) {
      const c = state.data.budgetCategories.find(x => x.id === id);
      Object.assign(c, { name, budget, icon: iconv });
    } else {
      state.data.budgetCategories.push({ id: uid(), name, icon: iconv, budget });
    }
    autoSave(); state.modal = null; render(); showToast('Categoría guardada'); return;
  }
  if (act === 'deleteCat') {
    const id = el.getAttribute('data-id');
    state.data.budgetCategories = state.data.budgetCategories.filter(x => x.id !== id);
    state.data.transactions = state.data.transactions.filter(x => x.categoryId !== id);
    autoSave(); state.modal = null; render(); showToast('Categoría eliminada'); return;
  }

  /* Debts */
  if (act === 'saveDebt') {
    const id = el.getAttribute('data-id');
    const name = document.getElementById('f_name').value.trim() || 'Deuda';
    const total = Number(document.getElementById('f_total').value) || 0;
    const paid = Number(document.getElementById('f_paid').value) || 0;
    const minPayment = Number(document.getElementById('f_min').value) || 0;
    const dueDate = document.getElementById('f_date').value;
    if (id) {
      const d = state.data.debts.find(x => x.id === id);
      Object.assign(d, { name, total, paid, minPayment, dueDate });
    } else {
      state.data.debts.push({ id: uid(), name, total, paid, minPayment, dueDate });
    }
    autoSave(); state.modal = null; render(); showToast('Deuda guardada'); return;
  }
  if (act === 'deleteDebt') {
    state.data.debts = state.data.debts.filter(x => x.id !== el.getAttribute('data-id'));
    autoSave(); state.modal = null; render(); showToast('Deuda eliminada'); return;
  }

  /* Savings goals */
  if (act === 'saveGoal') {
    const id = el.getAttribute('data-id');
    const name = document.getElementById('f_name').value.trim() || 'Meta';
    const target = Number(document.getElementById('f_target').value) || 0;
    const current = Number(document.getElementById('f_current').value) || 0;
    const iconv = el.getAttribute('data-icon');
    if (id) {
      const g = state.data.savingsGoals.find(x => x.id === id);
      Object.assign(g, { name, target, current, icon: iconv });
    } else {
      state.data.savingsGoals.push({ id: uid(), name, icon: iconv, target, current });
    }
    autoSave(); state.modal = null; render(); showToast('Meta guardada'); return;
  }
  if (act === 'deleteGoal') {
    state.data.savingsGoals = state.data.savingsGoals.filter(x => x.id !== el.getAttribute('data-id'));
    autoSave(); state.modal = null; render(); showToast('Meta eliminada'); return;
  }
  if (act === 'doContribute') {
    const id = el.getAttribute('data-id');
    const amount = Number(document.getElementById('f_amount').value) || 0;
    const g = state.data.savingsGoals.find(x => x.id === id);
    if (g && amount > 0) { g.current += amount; autoSave(); showToast('¡Abono agregado! 🎉'); }
    state.modal = null; render(); return;
  }

  /* Chat */
  if (act === 'sendChat') { sendChatMessage(); return; }
  if (act === 'chatChip') { sendChatMessage(el.textContent.trim()); return; }
}

/* ---------------- Chat flow ---------------- */
async function sendChatMessage(preset) {
  if (state.sending) return;
  const input = document.getElementById('chatInput');
  const text = preset || (input ? input.value.trim() : '');
  if (!text) return;

  state.chat.push({ role: 'user', content: text });
  state.sending = true;
  state._keepScroll = true;
  render();
  saveChatNow();

  const reply = await fetchAIResponse(state.data, state.chat);
  state.chat.push({ role: 'assistant', content: reply });
  state.sending = false;
  state._keepScroll = true;
  if (input) input.value = '';
  render();
  saveChatNow();
}

loadAll();
