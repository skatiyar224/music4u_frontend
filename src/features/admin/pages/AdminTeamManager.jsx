import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShieldCheck, Plus, Trash2, Pencil, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { getAdminHeaders, getAdminRoleLabel } from "@/features/admin/lib/adminAuth";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const PERM_OPTIONS = [
  { key: "view_dashboard", label: "Dashboard & Analytics" },
  { key: "manage_content", label: "Catalog (Songs, Videos, Albums, Genres)" },
  { key: "manage_sections", label: "Home Sections & Rules" },
  { key: "manage_algorithms", label: "Algorithm Studio & Jobs" },
  { key: "manage_ads", label: "Ads Manager (Audio & Video Ads)" },
  { key: "manage_plans", label: "Subscription Plans & Revenue" },
  { key: "manage_blogs", label: "Blogs" },
  { key: "manage_users", label: "Listeners List" },
  { key: "manage_team", label: "Manage Admin Team (Head Admin)" },
];

export default function AdminTeamManager() {
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("content_manager");
  const [department, setDepartment] = useState("");
  const [customPerms, setCustomPerms] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.team.list`, { headers: getAdminHeaders() });
      const data = await res.json();
      if (res.ok && data?.success) {
        setStaff(data.staff || []);
        setRoles(data.roles || []);
      } else {
        toast.error(data?.message || "Failed to load team");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("content_manager");
    setDepartment("");
    setCustomPerms([]);
    setOpenModal(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setName(member.name || "");
    setEmail(member.email || "");
    setPassword("");
    setRole(member.role || "editor");
    setDepartment(member.department || "");
    setCustomPerms((member.permissions || []).filter((p) => p !== "*"));
    setOpenModal(true);
  };

  const togglePerm = (p) => {
    setCustomPerms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || (!editing && (!email.trim() || !password.trim()))) {
      toast.error("Fill all required fields");
      return;
    }
    setSaving(true);
    try {
      const route = editing ? "admin.team.update" : "admin.team.create";
      const body = {
        ...(editing ? { id: editing.id } : { email: email.trim() }),
        name: name.trim(),
        role,
        department: department.trim(),
        permissions: customPerms,
        ...(password.trim() ? { password: password.trim() } : {}),
      };
      const res = await fetch(`${API_BASE}?q=${route}`, {
        method: "POST",
        headers: getAdminHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        toast.success(editing ? "Staff role updated" : "Staff user added with role!");
        setOpenModal(false);
        load();
      } else {
        toast.error(data?.message || "Save failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this admin staff account permanently?")) return;
    const res = await fetch(`${API_BASE}?q=admin.team.delete`, {
      method: "POST",
      headers: getAdminHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (res.ok && data?.success) {
      toast.success("Staff member removed");
      load();
    } else {
      toast.error(data?.message || "Delete failed");
    }
  };

  return (
    <div className="space-y-6 p-2 sm:p-4 text-slate-900">
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700 mb-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Head Admin Only (RBAC)
            </div>
            <CardTitle className="text-xl">Admin Team & Role-Based Access Control</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign specialized roles so different team members manage Content, Ads & Revenue, Algorithms, or Editorial independently.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4 mr-1" /> Add Staff User
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-6">
          {/* Role Matrix Summary */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {roles.map((r) => (
              <div key={r.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-bold text-slate-900">{r.label}</p>
                <p className="text-[11px] text-slate-600 mt-1 leading-snug">{r.description}</p>
              </div>
            ))}
          </div>

          {/* Staff Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 text-left">Staff Member</th>
                  <th className="px-4 py-2.5 text-left">Role</th>
                  <th className="px-4 py-2.5 text-left">Department</th>
                  <th className="px-4 py-2.5 text-left">Effective Permissions</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{m.name}</div>
                      <div className="text-xs text-slate-500">{m.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                        {getAdminRoleLabel(m.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{m.department || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(m.permissions || []).includes("*") ? (
                          <span className="rounded bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            ALL PERMISSIONS (*)
                          </span>
                        ) : (
                          (m.permissions || []).map((p) => (
                            <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700 font-mono">
                              {p}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                      </Button>
                      {m.role !== "super_admin" && (
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(m.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add / Edit Staff Modal */}
      {openModal && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold">{editing ? "Edit Staff Role & Permissions" : "Add New Admin Staff User"}</h3>
              <button type="button" onClick={() => setOpenModal(false)}><X className="w-4 h-4" /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Full Name *</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Email *</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!editing} required className="mt-1" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Assign Role *</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm bg-white">
                  <option value="super_admin">Head Admin (Super Admin)</option>
                  <option value="content_manager">Content Manager</option>
                  <option value="ad_manager">Ads & Monetization Manager</option>
                  <option value="algorithm_engineer">Algorithm Engineer</option>
                  <option value="editor">Editorial Manager</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium">Department</label>
                <Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. AdOps, Catalog" className="mt-1" />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">{editing ? "Reset Password (optional)" : "Password *"}</label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={!editing} placeholder="Min 6 characters" className="mt-1" />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Additional Custom Permission Overrides (Optional)</label>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                {PERM_OPTIONS.map((p) => (
                  <label key={p.key} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customPerms.includes(p.key)}
                      onChange={() => togglePerm(p.key)}
                      className="accent-sky-600"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save Role" : "Create Staff"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
