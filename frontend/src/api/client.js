export const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const TOKEN_KEY = "medicare_admin_token";
const ADMIN_USER_KEY = "medicare_admin_user";

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function getStoredAdmin() {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAdminSession(token, admin) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearAdminSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  } catch {
    // Ignore
  }
}

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401 && getAdminToken()) {
      clearAdminSession();
    }
    const message =
      (isJson && payload && (payload.error || payload.message)) ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

async function fetchWithRetry(url, fetchOptions, retries = 2) {
  const options = {
    cache: "no-store",
    ...fetchOptions,
  };
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);
      if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      return response;
    } catch (err) {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      throw err;
    }
  }
}

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const token = getAdminToken();

  const response = await fetchWithRetry(url, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  return parseResponse(response);
}

export async function apiGet(path) {
  return apiRequest(path, { method: "GET" });
}

export async function apiPost(path, body) {
  return apiRequest(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function apiPut(path, body) {
  return apiRequest(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function apiDelete(path) {
  return apiRequest(path, { method: "DELETE" });
}

export async function adminLogin(identifier, password) {
  const data = await apiPost("/admin/login", { identifier, password });
  if (data?.token && data?.admin) {
    setAdminSession(data.token, data.admin);
  }
  return data;
}

export async function adminLogout() {
  try {
    if (getAdminToken()) {
      await apiPost("/admin/logout", {});
    }
  } catch {
    // Always clear client session even if token already expired
  } finally {
    clearAdminSession();
  }
}

export function getExportCsvUrl() {
  return `${API_BASE_URL}/patients/export/csv`;
}

const eventSubscribers = new Set();
let sharedEventSource = null;
let sharedSseStatus = "connecting";
let reconnectTimer = null;
let reconnectDelayMs = 2000;

function notifySseStatus(status) {
  sharedSseStatus = status;
  for (const sub of eventSubscribers) {
    sub.onStatusChange?.(status);
  }
}

function notifySseUpdate(payload) {
  for (const sub of eventSubscribers) {
    sub.onUpdate?.(payload);
  }
}

function ensureSharedEventSource() {
  if (sharedEventSource || eventSubscribers.size === 0 || typeof EventSource === "undefined") {
    return;
  }

  const source = new EventSource(`${API_BASE_URL}/events`);
  sharedEventSource = source;

  source.addEventListener("connected", (event) => {
    reconnectDelayMs = 2000;
    notifySseStatus("live");
    try {
      const payload = JSON.parse(event.data);
      notifySseUpdate({ type: "connected", ...payload });
    } catch {
      notifySseUpdate({ type: "connected" });
    }
  });

  source.addEventListener("hospital-update", (event) => {
    reconnectDelayMs = 2000;
    notifySseStatus("live");
    try {
      const payload = JSON.parse(event.data);
      notifySseUpdate({ type: "hospital-update", ...payload });
    } catch {
      notifySseUpdate({ type: "hospital-update" });
    }
  });

  source.onerror = () => {
    notifySseStatus("reconnecting");
    source.close();
    if (sharedEventSource === source) {
      sharedEventSource = null;
    }
    if (eventSubscribers.size > 0 && !reconnectTimer) {
      const wait = reconnectDelayMs;
      reconnectDelayMs = Math.min(reconnectDelayMs * 2, 15000);
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        ensureSharedEventSource();
      }, wait);
    }
  };
}

export function subscribeHospitalEvents(onUpdate, onStatusChange) {
  if (typeof EventSource === "undefined") {
    onStatusChange?.("offline");
    return () => {};
  }

  const subscriber = { onUpdate, onStatusChange };
  eventSubscribers.add(subscriber);
  onStatusChange?.(sharedSseStatus);
  ensureSharedEventSource();

  return () => {
    eventSubscribers.delete(subscriber);
    if (eventSubscribers.size === 0) {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (sharedEventSource) {
        sharedEventSource.close();
        sharedEventSource = null;
      }
    }
  };
}
