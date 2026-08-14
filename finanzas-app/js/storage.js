// storage.js — all persistence (auto-save) logic lives here, isolated from rendering/state logic

const DATA_KEY = 'finance-data';
const CHAT_KEY = 'finance-chat';

export async function loadData(defaultDataFn) {
  try {
    const res = await window.storage.get(DATA_KEY, false);
    return res ? JSON.parse(res.value) : defaultDataFn();
  } catch (e) {
    return defaultDataFn();
  }
}

export async function saveData(data) {
  try {
    const res = await window.storage.set(DATA_KEY, JSON.stringify(data), false);
    return !!res;
  } catch (e) {
    return false;
  }
}

export async function loadChat() {
  try {
    const res = await window.storage.get(CHAT_KEY, false);
    return res ? JSON.parse(res.value) : [];
  } catch (e) {
    return [];
  }
}

export async function saveChat(chat) {
  try {
    const trimmed = chat.slice(-30);
    await window.storage.set(CHAT_KEY, JSON.stringify(trimmed), false);
    return trimmed;
  } catch (e) {
    return chat;
  }
}
