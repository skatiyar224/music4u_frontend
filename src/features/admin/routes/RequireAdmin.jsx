import React from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { isAdminAuthed, hasAdminPermission, getAdminUser, getAdminRoleLabel } from "@/features/admin/lib/adminAuth";
import { ShieldAlert } from "lucide-react";

const RequireAdmin = ({ children, permission = null }) => {
  const authed = isAdminAuthed();
  const loc = useLocation();
  const nav = useNavigate();

  if (!authed) return <Navigate to="/admin/login" state={{ from: loc }} replace />;

  if (permission && !hasAdminPermission(permission)) {
    const admin = getAdminUser();
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-slate-900">
        <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Your role (<b>{getAdminRoleLabel(admin?.role)}</b>) does not have permission (<code>{permission}</code>) to access this module.
          </p>
          <button
            onClick={() => nav("/admin")}
            className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return children;
};

export default RequireAdmin;
