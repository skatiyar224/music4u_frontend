import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { adminSignIn } from "@/features/admin/lib/adminAuth";
import { ArrowLeft, Mail, Lock, Music2, Eye, EyeOff, ShieldCheck } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const ROLE_QUICK_FILLS = [
  { label: "Head Admin", email: "admin@gmail.com", pass: "password123", badge: "All Access" },
  { label: "Content Mgr", email: "content@music4u.in", pass: "password123", badge: "Catalog" },
  { label: "Ads & Plans", email: "ads@music4u.in", pass: "password123", badge: "Ads & Rev" },
  { label: "Algo Eng", email: "algo@music4u.in", pass: "password123", badge: "AI & Rules" },
  { label: "Editor", email: "editor@music4u.in", pass: "password123", badge: "Blogs" },
];

const AdminLogin = () => {
  const [email, setEmail] = useState("admin@gmail.com");
  const [password, setPassword] = useState("password123");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const nav = useNavigate();
  const loc = useLocation();

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!email || !password) return setErr("Enter email & password");

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}?q=auth.adminLogin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password: password.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return setErr(data?.message || "Invalid admin credentials");
      }

      adminSignIn({ user: data.user, token: data.token, permissions: data.permissions });
      const dest = loc.state?.from?.pathname || "/admin";
      nav(dest, { replace: true });
    } catch {
      setErr("Could not reach backend server. Ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-100 text-slate-900 overflow-hidden flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-5xl rounded-3xl border border-slate-200 bg-white shadow-xl overflow-hidden grid md:grid-cols-[1.05fr_1fr]">
        {/* Left Hero */}
        <div className="hidden md:flex flex-col justify-between border-r border-slate-200 bg-gradient-to-br from-sky-100 via-slate-50 to-indigo-100 p-8">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-800 uppercase tracking-widest">
              <Music2 className="h-3.5 w-3.5" /> Music4U Enterprise Console
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                Role-Based <span className="text-sky-700">Admin Control</span>
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Granular RBAC console for Head Admin, Content Managers, Ads & Revenue Ops, Algorithm Engineers, and Editors.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quick-Fill Seeded Role Accounts (Click to test RBAC)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ROLE_QUICK_FILLS.map((r) => (
                  <button
                    key={r.email}
                    type="button"
                    onClick={() => { setEmail(r.email); setPassword(r.pass); }}
                    className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-left hover:border-sky-400 hover:bg-sky-50/50 transition"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>{r.label}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{r.badge}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{r.email}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Protected by Bearer Token + RBAC Permission Guards
          </div>
        </div>

        {/* Right Form */}
        <div className="p-6 sm:p-10 flex items-center justify-center bg-slate-50">
          <div className="w-full max-w-sm">
            <button
              type="button"
              onClick={() => nav("/")}
              className="mb-4 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Music4U
            </button>

            <h2 className="text-2xl font-bold text-slate-900">Admin Sign In</h2>
            <p className="mt-1 text-xs text-slate-500">Sign in with your assigned staff role credentials.</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Staff Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    className="w-full rounded-lg border border-slate-300 bg-white px-9 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@gmail.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? "text" : "password"}
                    className="w-full rounded-lg border border-slate-300 bg-white px-9 pr-10 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="password123"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {err && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{err}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50 transition"
              >
                {loading ? "Verifying Role…" : "Sign In to Console"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
