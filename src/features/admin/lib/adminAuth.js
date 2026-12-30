export const ADMIN_AUTH_KEY = "musicapp_admin";
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY || "";

export const ROLE_LABELS = {
  super_admin: "Head Admin",
  admin: "Head Admin",
  content_manager: "Content Manager",
  ad_manager: "Ads & Revenue Manager",
  algorithm_engineer: "Algorithm Engineer",
  editor: "Editorial Manager",
};

export const adminSignIn = (payload) => {
  // Supports { user, token, permissions } or legacy { email, name }
  const normalized = payload?.user
    ? {
        ...payload.user,
        token: payload.token || null,
        permissions: payload.permissions || payload.user.permissions || [],
      }
    : {
        name: payload?.name || "Admin",
        email: payload?.email || "",
        role: payload?.role || "super_admin",
        token: payload?.token || null,
        permissions: payload?.permissions || ["*"],
      };
  localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(normalized));
};

export const adminSignOut = () => {
  localStorage.removeItem(ADMIN_AUTH_KEY);
};

export const getAdminUser = () => {
  try {
    const raw = localStorage.getItem(ADMIN_AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getAdminToken = () => getAdminUser()?.token || null;

export const isAdminAuthed = () => !!getAdminUser();

export const hasAdminPermission = (perm) => {
  if (!perm) return true;
  const u = getAdminUser();
  if (!u) return false;
  if (u.role === "super_admin" || u.role === "admin") return true;
  const perms = Array.isArray(u.permissions) ? u.permissions : [];
  return perms.includes("*") || perms.includes(perm);
};

export const getAdminHeaders = (extra = {}) => {
  const token = getAdminToken();
  return {
    ...(ADMIN_KEY ? { "X-ADMIN-AUTH": ADMIN_KEY } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
};

export const getAdminRoleLabel = (role) => ROLE_LABELS[role] || "Staff";
