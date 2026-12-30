import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Crown, Plus, Trash2, Pencil, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { getAdminHeaders } from "@/features/admin/lib/adminAuth";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const INR = (v) => new Intl.NumberFormat("en-IN").format(v || 0);

export default function PlansManager() {
  const [plans, setPlans] = useState([]);
  const [subs, setSubs] = useState([]);
  const [revenue, setRevenue] = useState(0);
  const [activeSubs, setActiveSubs] = useState(0);
  const [loading, setLoading] = useState(true);

  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "", slug: "", tagline: "", monthly_price: 149, yearly_price: 1490,
    ad_free: true, audio_quality: "high", features: "", is_popular: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([
        fetch(`${API_BASE}?q=admin.plans.list`, { headers: getAdminHeaders() }).then((r) => r.json()),
        fetch(`${API_BASE}?q=admin.subscriptions.list`, { headers: getAdminHeaders() }).then((r) => r.json()),
      ]);
      if (pRes?.success) setPlans(pRes.plans || []);
      if (sRes?.success) {
        setSubs(sRes.subscriptions || []);
        setRevenue(sRes.total_revenue || 0);
        setActiveSubs(sRes.active_subscribers || 0);
      }
    } catch {
      toast.error("Failed to load plans & revenue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name, slug: p.slug, tagline: p.tagline || "",
      monthly_price: p.monthly_price, yearly_price: p.yearly_price,
      ad_free: !!p.ad_free, audio_quality: p.audio_quality || "high",
      features: (p.features || []).join("\n"), is_popular: !!p.is_popular,
    });
    setOpenModal(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "", slug: "", tagline: "", monthly_price: 199, yearly_price: 1990,
      ad_free: true, audio_quality: "high", features: "Zero Audio & Video Ads\nHigh-Def 320 kbps audio", is_popular: false,
    });
    setOpenModal(true);
  };

  const savePlan = async (e) => {
    e.preventDefault();
    const route = editing ? "admin.plan.update" : "admin.plan.create";
    const res = await fetch(`${API_BASE}?q=${route}`, {
      method: "POST",
      headers: getAdminHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ ...form, ...(editing ? { id: editing.id } : {}) }),
    });
    const data = await res.json();
    if (res.ok && data?.success) {
      toast.success(editing ? "Plan updated" : "Plan created");
      setOpenModal(false);
      load();
    } else {
      toast.error(data?.message || "Save failed");
    }
  };

  const deletePlan = async (id) => {
    if (!window.confirm("Delete this subscription plan?")) return;
    const res = await fetch(`${API_BASE}?q=admin.plan.delete`, {
      method: "POST",
      headers: getAdminHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Plan deleted");
      load();
    }
  };

  return (
    <div className="space-y-6 p-2 sm:p-4 text-slate-900">
      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Active Revenue</p>
          <p className="text-3xl font-bold text-emerald-700 mt-1">₹{INR(revenue)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Active Paid Subscribers</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{activeSubs}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Configured Packages</p>
          <p className="text-3xl font-bold text-sky-700 mt-1">{plans.length}</p>
        </div>
      </div>

      {/* Plans List */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="w-5 h-5 text-emerald-600" /> Subscription Packages
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="w-4 h-4 mr-1" /> Add Package</Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-base">{p.name}</h4>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.ad_free ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                    {p.ad_free ? "AD-FREE" : "WITH ADS"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{p.tagline}</p>
                <p className="text-lg font-bold mt-3">₹{INR(p.monthly_price)}/mo • ₹{INR(p.yearly_price)}/yr</p>
                <p className="text-[11px] text-slate-500 capitalize">Quality: {p.audio_quality}</p>
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 bg-white" onClick={() => openEdit(p)}>
                  <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                </Button>
                {p.slug !== "free" && (
                  <Button size="sm" variant="destructive" onClick={() => deletePlan(p.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-base">Recent Subscription Purchases</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left">User</th>
                <th className="px-4 py-2.5 text-left">Package</th>
                <th className="px-4 py-2.5 text-left">Amount</th>
                <th className="px-4 py-2.5 text-left">Tx ID</th>
                <th className="px-4 py-2.5 text-left">Status</th>
                <th className="px-4 py-2.5 text-left">Expires</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subs.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{s.user_name}</div>
                    <div className="text-xs text-slate-500">{s.user_email}</div>
                  </td>
                  <td className="px-4 py-2.5 capitalize font-medium">{s.plan_name} ({s.billing_cycle})</td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-emerald-700">₹{INR(s.amount_paid)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{s.transaction_id}</td>
                  <td className="px-4 py-2.5 capitalize">{s.status}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">
                    {s.expires_at ? new Date(s.expires_at).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Plan Modal */}
      {openModal && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <form onSubmit={savePlan} className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold">{editing ? "Edit Package" : "New Subscription Package"}</h3>
              <button type="button" onClick={() => setOpenModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Plan Name</label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Slug</label>
                <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} disabled={!!editing} required className="mt-1" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium">Tagline</label>
              <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="mt-1" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium">Monthly (₹)</label>
                <Input type="number" value={form.monthly_price} onChange={(e) => setForm({ ...form, monthly_price: Number(e.target.value) })} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Yearly (₹)</label>
                <Input type="number" value={form.yearly_price} onChange={(e) => setForm({ ...form, yearly_price: Number(e.target.value) })} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Audio Quality</label>
                <select value={form.audio_quality} onChange={(e) => setForm({ ...form, audio_quality: e.target.value })} className="mt-1 w-full border rounded px-2 py-2 text-xs bg-white">
                  <option value="standard">Standard</option>
                  <option value="high">High (320k)</option>
                  <option value="lossless">Lossless</option>
                </select>
              </div>
            </div>
            <div className="flex gap-6 text-xs">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.ad_free} onChange={(e) => setForm({ ...form, ad_free: e.target.checked })} /> Ad-Free</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_popular} onChange={(e) => setForm({ ...form, is_popular: e.target.checked })} /> Mark Popular</label>
            </div>
            <div>
              <label className="text-xs font-medium">Features (one per line)</label>
              <textarea rows={4} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className="mt-1 w-full border rounded-lg p-2 text-xs" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
              <Button type="submit">Save Package</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
