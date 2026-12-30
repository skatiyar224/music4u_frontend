// src/features/music/lib/session.js

const AUTH_EVENT = "auth-changed";

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getAuthObject() {
  return readJson("auth.v1");
}

export function getCurrentUserId() {
  const a = getAuthObject();
  const id = a?.user?.id;
  // MongoDB ObjectIds are strings — do NOT coerce with Number()
  if (id == null || id === "") return null;
  return String(id);
}

export function getAuthToken() {
  const a = getAuthObject();
  return a?.token || null;
}

export function getUserName() {
  const a = getAuthObject();
  return a?.user?.name || null;
}

export function isLoggedIn() {
  return !!getCurrentUserId();
}

/* 🔔 AUTH CHANGE NOTIFIER */

export function notifyAuthChanged() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function onAuthChanged(cb) {
  window.addEventListener(AUTH_EVENT, cb);
  return () => window.removeEventListener(AUTH_EVENT, cb);
}
