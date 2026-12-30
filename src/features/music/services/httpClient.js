import { getAuthToken } from "@/features/music/lib/session";

export const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY || "";

export function buildHeaders(extra = {}) {
  const token = getAuthToken();
  return {
    ...(ADMIN_KEY ? { "X-ADMIN-AUTH": ADMIN_KEY } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export async function requestJSON(q, { method = "GET", params = {}, body = null, headers = {} } = {}) {
  const url = new URL(API_BASE);
  url.searchParams.set("q", q);
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, String(v));
    }
  });

  const opts = {
    method,
    headers: buildHeaders(headers),
  };

  if (body instanceof FormData) {
    opts.body = body;
  } else if (body !== null && method !== "GET") {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }

  const res = await fetch(url.toString(), opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}
