// views.js — pure render functions: (state) => HTML string. No event wiring, no storage calls.

import { icon, ICON_CHOICES } from './icons.js';
import { money, esc, clamp, colorFor, formatDate, totals, healthScore, categorySpent, uid } from './state.js';

export function emptyState(txt) {
  return `<div class="empty-state">${esc(txt)}</div>`;
}

/* ---------------- Onboarding ---------------- */
export function viewOnboarding(state) {
  const step = state.onboardStep || 1;
  const total = 3;
  const progress = Array.from({ length: total }, (_, i) => `<i class="${i < step ? 'done' : ''}"></i>`).join('');

  if (step === 1) {
    return `
      <div class="onboard-screen">
        <div class="onboard-progress">${progress}</div>
        <div class="onboard-emoji">${icon('waveHand', 40)}</div>
        <div class="onboard-title">Bienvenido a Raíz</div>
        <div class="onboard-sub">Una app simple y humana para ayudarte a organizar tu dinero, cumplir tus metas y vivir con más tranquilidad. Primero, ¿cómo te llamas?</div>
        <div class="onboard-body">
          <div class="field"><label>Tu nombre</label><input id="ob_name" placeholder="Ej: Tomás" value="${esc(state.data.name || '')}" autofocus/></div>
        </div>
        <div class="onboard-foot">
          <button class="btn btn-primary btn-block" data-act="obNext1">Continuar</button>
        </div>
      </div>`;
  }
  if (step === 2) {
    return `
      <div class="onboard-screen">
        <div class="onboard-progress">${progress}</div>
        <div class="onboard-emoji">${icon('wallet', 36)}</div>
        <div class="onboard-title">¿Cuál es tu ingreso mensual?</div>
        <div class="onboard-sub">Con esto calculamos tu presupuesto restante y tu salud financiera. Puedes cambiarlo cuando quieras.</div>
        <div class="onboard-body">
          <div class="field"><label>Ingreso mensual aproximado</label><input id="ob_income" type="number" placeholder="0" value="${state.data.income || ''}" autofocus/></div>
        </div>
        <div class="onboard-foot">
          <button class="btn btn-ghost" data-act="obBack">Atrás</button>
          <button class="btn btn-primary btn-block" data-act="obNext2">Continuar</button>
        </div>
      </div>`;
  }
  // step 3
  return `
    <div class="onboard-screen">
      <div class="onboard-progress">${progress}</div>
      <div class="onboard-emoji">${icon('sparkles', 36)}</div>
      <div class="onboard-title">Empecemos a ordenar</div>
      <div class="onboard-sub">¿Quieres agregar algo ahora? Puedes omitir este paso y hacerlo después desde la app.</div>
      <div class="onboard-body">
        <div class="onboard-quick">
          <div class="oq" data-act="addType" data-type="debt">
            <div class="oqicon">${icon('wallet', 18)}</div>
            <div class="oqtext"><div class="t1">Registrar una deuda</div><div class="t2">Tarjetas, préstamos, dinero que debes</div></div>
          </div>
          <div class="oq" data-act="addType" data-type="cat">
            <div class="oqicon">${icon('chart', 18)}</div>
            <div class="oqtext"><div class="t1">Crear categoría de gasto</div><div class="t2">Arriendo, comida, transporte…</div></div>
          </div>
          <div class="oq" data-act="addType" data-type="goal">
            <div class="oqicon">${icon('piggy', 18)}</div>
            <div class="oqtext"><div class="t1">Crear meta de ahorro</div><div class="t2">Un viaje, un fondo de emergencia…</div></div>
          </div>
        </div>
      </div>
      <div class="onboard-foot">
        <button class="btn btn-ghost" data-act="obBack">Atrás</button>
        <button class="btn btn-primary btn-block" data-act="obFinish">Ir a mi app</button>
      </div>
    </div>`;
}

/* ---------------- Bottom nav ---------------- */
export function bottomNav(state) {
  const items = [
    { k: 'home', ic: 'home', lbl: 'Inicio' },
    { k: 'debts', ic: 'wallet', lbl: 'Deudas' },
    { k: '__fab__' },
    { k: 'savings', ic: 'piggy', lbl: 'Ahorros' },
    { k: 'ia', ic: 'sparkles', lbl: 'IA' },
  ];
  return `<div class="bottomnav">
    ${items.map(it => it.k === '__fab__'
      ? `<div class="fab" data-act="openAdd">${icon('plus', 22)}</div>`
      : `<button class="navitem ${state.route === it.k ? 'active' : ''}" data-nav="${it.k}">${icon(it.ic, 20)}<span>${it.lbl}</span></button>`
    ).join('')}
  </div>`;
}

function autosaveBadge(state) {
  const s = state.saveStatus || 'idle';
  const label = s === 'saving' ? 'Guardando…' : s === 'saved' ? 'Guardado' : 'Autoguardado activo';
  return `<span class="autosave ${s}"><span class="adot"></span>${label}</span>`;
}

/* ---------------- HOME ---------------- */
export function viewHome(state) {
  const t = totals(state.data);
  const score = healthScore(state.data);
  const scoreColor = score >= 70 ? 'var(--sage)' : score >= 45 ? 'var(--accent-2)' : 'var(--rust)';
  const circumference = 2 * Math.PI * 54;
  const dash = circumference * (score / 100);
  const msg = score >= 70 ? '¡Vas por buen camino!' : score >= 45 ? 'Puedes mejorar, paso a paso.' : 'Ordenemos tus finanzas juntos.';

  return `
    <div class="topbar">
      <div>
        <div class="greet">Hola, ${esc(state.data.name || 'de nuevo')} 👋</div>
        <div class="sub">${autosaveBadge(state)}</div>
      </div>
      <div class="iconbtn" data-act="none">${icon('bell', 18)}</div>
    </div>

    <div class="card">
      <div class="gauge-wrap">
        <div class="gauge-label">Tu salud financiera</div>
        <svg width="140" height="140" viewBox="0 0 140 140">
          <circle cx="70" cy="70" r="54" fill="none" stroke="var(--surface-2)" stroke-width="11"/>
          <circle cx="70" cy="70" r="54" fill="none" stroke="${scoreColor}" stroke-width="11"
            stroke-linecap="round" stroke-dasharray="${dash} ${circumference}"
            transform="rotate(-90 70 70)"/>
        </svg>
        <div class="gauge-score" style="color:${scoreColor}">${score}<sup>/100</sup></div>
        <div class="gauge-msg" style="color:${scoreColor}">${msg}</div>
      </div>
      <div class="stat-row">
        <div class="stat-chip debt"><div class="lbl">Deudas totales</div><div class="val num">${money(t.totalDebt)}</div></div>
        <div class="stat-chip save"><div class="lbl">Ahorros totales</div><div class="val num">${money(t.totalSaved)}</div></div>
        <div class="stat-chip budget"><div class="lbl">Presupuesto restante</div><div class="val num">${money(t.remaining)}</div></div>
      </div>
    </div>

    <div class="section-title">Accesos rápidos</div>
    <div class="card quick-list">
      <div class="quick-item income" data-act="addType" data-type="income"><div class="qicon">${icon('arrowDown', 16)}</div><div class="qtext">Registrar ingreso</div><div class="chev">${icon('chev', 16)}</div></div>
      <div class="quick-item expense" data-act="addType" data-type="expense"><div class="qicon">${icon('arrowUp', 16)}</div><div class="qtext">Registrar gasto</div><div class="chev">${icon('chev', 16)}</div></div>
      <div class="quick-item" data-nav="debts"><div class="qicon">${icon('wallet', 16)}</div><div class="qtext">Ver todas mis deudas</div><div class="chev">${icon('chev', 16)}</div></div>
      <div class="quick-item" data-nav="budget"><div class="qicon">${icon('chart', 16)}</div><div class="qtext">Mi presupuesto</div><div class="chev">${icon('chev', 16)}</div></div>
      <div class="quick-item" data-nav="savings"><div class="qicon">${icon('piggy', 16)}</div><div class="qtext">Mis ahorros</div><div class="chev">${icon('chev', 16)}</div></div>
    </div>

    <div class="section-title">Personaliza tu experiencia</div>
    <div class="custom-row">
      ${['heart:Salud', 'book:Educación', 'paw:Mascotas', 'trend:Inversiones', 'house:Hogar'].map(p => {
        const [ic, lbl] = p.split(':');
        return `<div class="custom-chip" data-act="quickCat" data-icon="${ic}" data-label="${lbl}">
          <div class="ci">${icon(ic, 20)}</div><span>${lbl}</span>
        </div>`;
      }).join('')}
      <div class="custom-chip" data-act="openAdd">
        <div class="ci" style="color:var(--accent-2); border-color:var(--accent);">${icon('plus', 20)}</div><span>Agregar</span>
      </div>
    </div>

    <div class="card tip-card" style="margin-top:14px;">
      <div class="ticon">${icon('lock', 18)}</div>
      <p><b>Seguro y privado.</b> Tus datos se guardan solo en tu cuenta y nadie más tiene acceso a ellos.</p>
    </div>
  `;
}

/* ---------------- DEBTS ---------------- */
export function viewDebts(state) {
  const t = totals(state.data);
  const debts = state.data.debts;
  return `
    <div class="headerrow">
      <div class="iconbtn back" data-nav="home">${icon('back', 18)}</div>
      <h2>Mis deudas</h2>
      <div class="spacer"></div>
      ${autosaveBadge(state)}
      <div class="iconbtn" data-act="addType" data-type="debt">${icon('plus', 18)}</div>
    </div>
    <div class="card debt-total-card">
      <div class="lbl">Deuda total</div>
      <div class="amt num">${money(t.totalDebt)}</div>
    </div>
    <div class="card list-card" style="margin-top:12px;">
      ${debts.length === 0 ? emptyState('Aún no registras deudas. Toca “+” para agregar la primera.') :
        debts.map(d => {
          const remaining = Math.max(0, d.total - d.paid);
          const pct = d.total > 0 ? clamp(Math.round((d.paid / d.total) * 100), 0, 100) : 0;
          const ringColor = pct >= 66 ? 'var(--sage)' : pct >= 33 ? 'var(--accent-2)' : 'var(--rust)';
          const c = 2 * Math.PI * 20;
          return `<div class="item-row" data-act="editDebt" data-id="${d.id}">
            <div class="item-main">
              <div class="name">${esc(d.name)}</div>
              <div class="amt num" style="color:var(--rust)">${money(remaining)}</div>
              <div class="meta">Pago mínimo: ${money(d.minPayment)} · Vence: ${formatDate(d.dueDate)}</div>
            </div>
            <div class="ring">
              <svg width="52" height="52" viewBox="0 0 52 52">
                <circle cx="26" cy="26" r="20" fill="none" stroke="var(--surface-2)" stroke-width="5"/>
                <circle cx="26" cy="26" r="20" fill="none" stroke="${ringColor}" stroke-width="5" stroke-linecap="round"
                  stroke-dasharray="${c * pct / 100} ${c}"/>
              </svg>
              <div class="pct">${pct}%</div>
            </div>
          </div>`;
        }).join('')
      }
    </div>
    ${debts.length > 0 ? `<div class="card tip-card" style="margin-top:12px;">
      <div class="ticon">${icon('sparkles', 18)}</div>
      <p><b>Tip IA:</b> pídele al asistente un plan concreto para pagar tus deudas más rápido según tu presupuesto actual.</p>
    </div>` : ''}
  `;
}

/* ---------------- BUDGET ---------------- */
export function viewBudget(state) {
  const d = state.data;
  const t = totals(d);
  const cats = d.budgetCategories;
  const spentByCat = cats.map(c => categorySpent(d, c.id));
  const totalSpentForDonut = spentByCat.reduce((s, v) => s + v, 0) || 1;
  let accFrac = 0;
  const r = 46, c = 2 * Math.PI * r;
  const segs = cats.map((cat, i) => {
    const frac = spentByCat[i] / totalSpentForDonut;
    const seg = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${colorFor(i)}" stroke-width="14"
      stroke-dasharray="${c * frac} ${c}" stroke-dashoffset="${-accFrac * c}" transform="rotate(-90 60 60)"/>`;
    accFrac += frac;
    return seg;
  }).join('');

  const recentTx = d.transactions.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8);

  return `
    <div class="headerrow">
      <div class="iconbtn back" data-nav="home">${icon('back', 18)}</div>
      <h2>Mi presupuesto</h2>
      <div class="spacer"></div>
      ${autosaveBadge(state)}
    </div>
    <div class="card">
      <div class="donut-wrap">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="14"/>
          ${cats.length ? segs : ''}
        </svg>
        <div class="donut-mid">
          <div class="row income"><span class="l">Ingresos</span><span class="v num">${money(t.totalIncome)}</span></div>
          <div class="row expense"><span class="l">Gastos</span><span class="v num">${money(t.totalSpent)}</span></div>
          <div class="row rest"><span class="l">Restante</span><span class="v num">${money(t.remaining)}</span></div>
        </div>
      </div>
      <div class="quickadd-row">
        <button class="btn btn-income btn-sm btn-block" data-act="addType" data-type="income">${icon('arrowDown', 14)} Nuevo ingreso</button>
        <button class="btn btn-expense btn-sm btn-block" data-act="addType" data-type="expense">${icon('arrowUp', 14)} Nuevo gasto</button>
      </div>
    </div>

    <div class="section-title">Categorías de gasto</div>
    <div class="card list-card">
      ${cats.length === 0 ? emptyState('Crea tu primera categoría para organizar tus gastos.') :
        cats.map((cat, i) => {
          const spent = spentByCat[i];
          const pct = cat.budget > 0 ? clamp(Math.round((spent / cat.budget) * 100), 0, 999) : 0;
          const over = spent > cat.budget;
          return `<div class="item-row" data-act="editCat" data-id="${cat.id}" style="align-items:center;">
            <div class="qicon" style="background:${colorFor(i)}22; color:${colorFor(i)};">${icon(cat.icon || 'more', 16)}</div>
            <div class="cwrap">
              <div style="display:flex; justify-content:space-between; align-items:baseline;">
                <span class="cn">${esc(cat.name)}</span>
                <span class="camt num" style="color:${over ? 'var(--rust)' : 'var(--text-mute)'}">${money(spent)} / ${money(cat.budget)}</span>
              </div>
              <div class="cbar"><i style="width:${clamp(pct, 0, 100)}%; background:${over ? 'var(--rust)' : colorFor(i)};"></i></div>
            </div>
          </div>`;
        }).join('')
      }
      <div class="item-row" data-act="addType" data-type="cat" style="justify-content:center; color:var(--accent-2); font-weight:600; font-size:13px; cursor:pointer;">
        ${icon('plus', 15)}&nbsp; Agregar categoría
      </div>
    </div>

    <div class="section-title">Movimientos recientes</div>
    <div class="card list-card">
      ${recentTx.length === 0 ? emptyState('Aún no registras ingresos ni gastos este mes.') :
        recentTx.map(tx => {
          const cat = cats.find(c => c.id === tx.categoryId);
          return `<div class="tx-row">
            <div class="tx-icon ${tx.type === 'income' ? 'in' : 'out'}">${icon(tx.type === 'income' ? 'arrowDown' : 'arrowUp', 14)}</div>
            <div class="tx-mid">
              <div class="t1">${esc(tx.note) || (tx.type === 'income' ? 'Ingreso' : (cat ? cat.name : 'Gasto'))}</div>
              <div class="t2">${formatDate(tx.date)}${tx.type === 'expense' && cat ? ' · ' + esc(cat.name) : ''}</div>
            </div>
            <div class="tx-amt ${tx.type === 'income' ? 'in' : 'out'} num">${tx.type === 'income' ? '+' : '-'}${money(tx.amount)}</div>
            <div class="tx-del" data-act="deleteTx" data-id="${tx.id}">${icon('x', 14)}</div>
          </div>`;
        }).join('')
      }
    </div>
  `;
}

/* ---------------- SAVINGS ---------------- */
export function viewSavings(state) {
  const d = state.data;
  const t = totals(d);
  return `
    <div class="headerrow">
      <div class="iconbtn back" data-nav="home">${icon('back', 18)}</div>
      <h2>Mis ahorros</h2>
      <div class="spacer"></div>
      ${autosaveBadge(state)}
      <div class="iconbtn" data-act="addType" data-type="goal">${icon('plus', 18)}</div>
    </div>
    <div class="card debt-total-card">
      <div class="lbl">Ahorros totales</div>
      <div class="amt num" style="color:var(--sage)">${money(t.totalSaved)}</div>
    </div>
    <div class="section-title">Mis metas</div>
    ${d.savingsGoals.length === 0 ? `<div class="card">${emptyState('Crea tu primera meta de ahorro.')}</div>` :
      d.savingsGoals.map((g, i) => {
        const pct = g.target > 0 ? clamp(Math.round((g.current / g.target) * 100), 0, 999) : 0;
        return `<div class="card goal-card" data-id="${g.id}">
          <div class="goal-head">
            <div class="goal-icon" style="background:${colorFor(i)}22; color:${colorFor(i)};">${icon(g.icon || 'target', 20)}</div>
            <div>
              <div class="goal-name">${esc(g.name)}</div>
              <div class="goal-amt num">${money(g.current)} / ${money(g.target)}</div>
            </div>
            <div class="goal-pct">${pct}%</div>
          </div>
          <div class="goal-bar"><i style="width:${clamp(pct, 0, 100)}%"></i></div>
          <div class="goal-actions">
            <button class="btn btn-primary btn-sm" data-act="contribute" data-id="${g.id}">${icon('plus', 13)} Abonar</button>
            <button class="btn btn-ghost btn-sm" data-act="editGoal" data-id="${g.id}">${icon('edit', 13)} Editar</button>
          </div>
        </div>`;
      }).join('')
    }
    <div class="card quote-card" style="margin-top:14px;">
      <p>"El ahorro no se trata de cuánto ganas, sino de cuánto guardas para tu futuro."</p>
    </div>
  `;
}

/* ---------------- IA CHAT ---------------- */
export function viewChat(state) {
  const msgs = state.chat;
  return `
    <div class="headerrow">
      <div class="iconbtn back" data-nav="home">${icon('back', 18)}</div>
      <h2>Asistente IA</h2>
      <div class="spacer"></div>
    </div>
    <div class="chat-scroll">
      ${msgs.length === 0 ? `<div class="msg bot">¡Hola${state.data.name ? ', ' + esc(state.data.name) : ''}! 👋 Soy tu asistente financiero. Puedo revisar tus deudas, tu presupuesto y tus metas de ahorro para darte consejos concretos. ¿En qué puedo ayudarte hoy?</div>` : ''}
      ${msgs.map(m => `<div class="msg ${m.role === 'user' ? 'user' : 'bot'}">${esc(m.content)}</div>`).join('')}
      ${state.sending ? `<div class="msg bot typing"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>` : ''}
    </div>
    ${msgs.length === 0 && !state.sending ? `<div class="chips-row">
      <div class="chip" data-act="chatChip">¿Cómo salgo de deudas más rápido?</div>
      <div class="chip" data-act="chatChip">Analiza mi presupuesto</div>
      <div class="chip" data-act="chatChip">Tips para ahorrar más</div>
    </div>` : ''}
    <div class="chat-inputbar">
      <input id="chatInput" type="text" placeholder="Escribe tu mensaje…" ${state.sending ? 'disabled' : ''} />
      <button class="sendbtn" data-act="sendChat" ${state.sending ? 'disabled' : ''}>${icon('send', 15)}</button>
    </div>
  `;
}

/* ---------------- Modal ---------------- */
export function renderModal(state) {
  const m = state.modal;
  let content = '';

  if (m.type === 'chooseType') {
    content = `
      <h3>¿Qué quieres agregar?</h3>
      <div class="type-toggle">
        <button data-act="addType" data-type="income">${icon('arrowDown', 18)}Ingreso</button>
        <button data-act="addType" data-type="expense">${icon('arrowUp', 18)}Gasto</button>
        <button data-act="addType" data-type="debt">${icon('wallet', 18)}Deuda</button>
        <button data-act="addType" data-type="goal">${icon('piggy', 18)}Ahorro</button>
      </div>
      <button class="btn btn-ghost btn-block" data-act="closeModal">Cancelar</button>
    `;
  } else if (m.type === 'income' || m.type === 'expense') {
    const kind = m.type;
    const e = m.payload || {};
    const cats = state.data.budgetCategories;
    content = `
      <h3>${kind === 'income' ? 'Registrar ingreso' : 'Registrar gasto'}</h3>
      <div class="field"><label>Monto</label><input id="f_amount" type="number" placeholder="0" autofocus/></div>
      <div class="field"><label>Fecha</label><input id="f_date" type="date" value="${e.date || new Date().toISOString().slice(0,10)}"/></div>
      ${kind === 'expense' ? `
        <label style="font-size:12px; color:var(--text-mute); display:block; margin-bottom:6px; font-weight:500;">Categoría</label>
        ${cats.length === 0
          ? `<p class="hint">Aún no tienes categorías. Crea una primero para poder clasificar tus gastos.</p>
             <button class="btn btn-ghost btn-block" data-act="addType" data-type="cat" style="margin-bottom:14px;">${icon('plus',14)} Crear categoría</button>`
          : `<div class="cat-chip-picker">
              ${cats.map((c,i) => `<div class="cat-chip" data-picker="cat" data-val="${c.id}">${icon(c.icon||'more',14)} ${esc(c.name)}</div>`).join('')}
            </div>`
        }
      ` : ''}
      <div class="field"><label>Nota (opcional)</label><input id="f_note" placeholder="${kind === 'income' ? 'Ej: Bono, freelance' : 'Ej: Supermercado'}"/></div>
      <div class="modal-actions">
        <button class="btn ${kind==='income'?'btn-income':'btn-expense'} btn-block" data-act="saveTx" data-kind="${kind}" ${kind === 'expense' && cats.length === 0 ? 'disabled' : ''}>Guardar</button>
      </div>
    `;
  } else if (m.type === 'debt') {
    const e = m.payload || {};
    content = `
      <h3>${e.id ? 'Editar deuda' : 'Nueva deuda'}</h3>
      <div class="field"><label>Nombre</label><input id="f_name" value="${esc(e.name || '')}" placeholder="Ej: Tarjeta de crédito"/></div>
      <div class="field"><label>Monto total</label><input id="f_total" type="number" value="${e.total || ''}" placeholder="450000"/></div>
      <div class="field"><label>Ya pagado</label><input id="f_paid" type="number" value="${e.paid || 0}" placeholder="0"/></div>
      <div class="field"><label>Pago mínimo mensual</label><input id="f_min" type="number" value="${e.minPayment || ''}" placeholder="25000"/></div>
      <div class="field"><label>Fecha de vencimiento</label><input id="f_date" type="date" value="${e.dueDate || ''}"/></div>
      <div class="modal-actions">
        ${e.id ? `<button class="btn btn-danger" data-act="deleteDebt" data-id="${e.id}">${icon('trash', 14)}</button>` : ''}
        <button class="btn btn-primary" data-act="saveDebt" data-id="${e.id || ''}">Guardar</button>
      </div>
    `;
  } else if (m.type === 'cat') {
    const e = m.payload || {};
    content = `
      <h3>${e.id ? 'Editar categoría' : 'Nueva categoría de gasto'}</h3>
      <div class="field"><label>Nombre</label><input id="f_name" value="${esc(e.name || '')}" placeholder="Ej: Salud"/></div>
      <div class="icon-picker">
        ${ICON_CHOICES.map(ic => `<div class="icon-opt ${e.icon === ic ? 'active' : (!e.icon && ic === ICON_CHOICES[0] ? 'active' : '')}" data-picker="icon" data-val="${ic}">${icon(ic, 18)}</div>`).join('')}
      </div>
      <div class="field"><label>Presupuesto mensual</label><input id="f_budget" type="number" value="${e.budget || ''}" placeholder="150000"/></div>
      <div class="modal-actions">
        ${e.id ? `<button class="btn btn-danger" data-act="deleteCat" data-id="${e.id}">${icon('trash', 14)}</button>` : ''}
        <button class="btn btn-primary" data-act="saveCat" data-id="${e.id || ''}" data-icon="${e.icon || ICON_CHOICES[0]}">Guardar</button>
      </div>
    `;
  } else if (m.type === 'goal') {
    const e = m.payload || {};
    content = `
      <h3>${e.id ? 'Editar meta' : 'Nueva meta de ahorro'}</h3>
      <div class="field"><label>Nombre</label><input id="f_name" value="${esc(e.name || '')}" placeholder="Ej: Viaje a Japón"/></div>
      <div class="icon-picker">
        ${ICON_CHOICES.map(ic => `<div class="icon-opt ${e.icon === ic ? 'active' : (!e.icon && ic === ICON_CHOICES[0] ? 'active' : '')}" data-picker="icon" data-val="${ic}">${icon(ic, 18)}</div>`).join('')}
      </div>
      <div class="field"><label>Meta total</label><input id="f_target" type="number" value="${e.target || ''}" placeholder="1500000"/></div>
      <div class="field"><label>Ahorrado hasta ahora</label><input id="f_current" type="number" value="${e.current || 0}" placeholder="0"/></div>
      <div class="modal-actions">
        ${e.id ? `<button class="btn btn-danger" data-act="deleteGoal" data-id="${e.id}">${icon('trash', 14)}</button>` : ''}
        <button class="btn btn-primary" data-act="saveGoal" data-id="${e.id || ''}" data-icon="${e.icon || ICON_CHOICES[0]}">Guardar</button>
      </div>
    `;
  } else if (m.type === 'contribute') {
    const e = m.payload || {};
    content = `
      <h3>Abonar a "${esc(e.name)}"</h3>
      <div class="field"><label>Monto a abonar</label><input id="f_amount" type="number" placeholder="20000" autofocus/></div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-block" data-act="doContribute" data-id="${e.id}">Confirmar</button>
      </div>
    `;
  } else if (m.type === 'quickCat') {
    const e = m.payload || {};
    content = `
      <h3>Agregar categoría "${esc(e.label)}"</h3>
      <div class="field"><label>Presupuesto mensual</label><input id="f_budget" type="number" placeholder="100000"/></div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-block" data-act="saveQuickCat" data-icon="${e.icon}" data-label="${esc(e.label)}">Agregar</button>
      </div>
    `;
  } else if (m.type === 'editIncome') {
    content = `
      <h3>Ingreso mensual base</h3>
      <div class="field"><label>Monto</label><input id="f_income" type="number" value="${state.data.income || ''}" placeholder="0" autofocus/></div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-block" data-act="saveIncome">Guardar</button>
      </div>
    `;
  }

  return `<div class="modal-backdrop" data-act="backdrop">
    <div class="modal-sheet" data-stop="1">${content}</div>
  </div>`;
}
