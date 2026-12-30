import { getAdminHeaders } from "@/features/admin/lib/adminAuth";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Music2,
  Youtube,
  ListMusic,
  LayoutDashboard,
  ChevronRight,
  Sliders,
  UploadCloud,
  Zap,
  Database,
  Megaphone,
  Crown,
  ShieldCheck,
} from "lucide-react";
import { hasAdminPermission } from "@/features/admin/lib/adminAuth";
import { toast } from "sonner";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY;


const StatCard = ({ icon: Icon, label, value, subLabel, loading }) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <div>
        <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">{label}</div>
        <div className="mt-1 text-2xl sm:text-3xl font-semibold text-slate-900">{loading ? "…" : value}</div>
        {subLabel && <div className="mt-1 text-[11px] text-slate-500">{subLabel}</div>}
      </div>
      <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
        <Icon className="w-5 h-5 text-sky-500" />
      </div>
    </div>
  </div>
);

const QuickAction = ({ icon: Icon, label, desc, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left hover:bg-sky-50 hover:border-sky-200 transition-all"
  >
    <div className="flex items-center gap-3 min-w-0">
      <div className="h-9 w-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center">
        <Icon className="w-4 h-4 text-sky-600" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-slate-900 truncate">{label}</div>
        {desc && <div className="text-[11px] text-slate-500 truncate">{desc}</div>}
      </div>
    </div>
    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 shrink-0" />
  </button>
);

const Dashboard = () => {
  const nav = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.analytics.dashboard`, { headers: getAdminHeaders() });
      const data = await res.json();
      if (res.ok && data?.success) setAnalytics(data.data);
      else toast.error(data?.message || "Failed to load analytics");
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const totals = analytics?.totals || {};
  const videoTypes = analytics?.video_type_distribution || [];
  const audioMoods = analytics?.audio_mood_distribution || [];
  const maxVideoTypeCount = Math.max(1, ...videoTypes.map((x) => x.count));
  const maxMoodCount = Math.max(1, ...audioMoods.map((x) => x.count));

  return (
    <div className="space-y-6 p-2 sm:p-4 text-slate-900">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-sm">
        <div>
          <div className="inline-flex h-5 items-center rounded-full bg-sky-50 px-2 border border-sky-200 text-xs text-sky-700 mb-1.5">
            <LayoutDashboard className="w-3.5 h-3.5 mr-1" /> Dual-Platform Intelligence
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Music4U Command Center</h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Real-time overview of Audio streams, multi-format Video catalog, cache performance & recommendation signals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {analytics?.cache && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-slate-700">
              <Database className="w-3.5 h-3.5 text-sky-600" />
              Cache Hit: <b>{analytics.cache.hit_rate}%</b>
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-700 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Online
          </span>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Users" value={totals.users ?? 0} subLabel="Registered listeners" icon={Users} loading={loading} />
        <StatCard label="Audio Tracks" value={totals.songs ?? 0} subLabel="Spotify-style audio catalog" icon={Music2} loading={loading} />
        <StatCard label="YouTube Videos" value={totals.yt_songs ?? 0} subLabel="Music, podcasts, storytelling" icon={Youtube} loading={loading} />
        <StatCard label="Active Revenue / Subs" value={`₹${totals.total_revenue ?? 0} (${totals.active_subscribers ?? 0})`} subLabel={`Ads CTR: ${totals.ad_ctr ?? 0}% • Markov edges: ${totals.markov_edges ?? 0}`} icon={Crown} loading={loading} />
      </div>

      {/* Distributions + Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Video Format Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Video Format Distribution</h3>
          <div className="space-y-2.5">
            {videoTypes.map((v) => (
              <div key={v.type} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="capitalize font-medium text-slate-700">{v.type.replace("_", " ")}</span>
                  <span className="text-slate-500">{v.count} videos • {v.plays} plays</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-sky-500" style={{ width: `${(v.count / maxVideoTypeCount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Audio Mood Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Audio Mood Coverage</h3>
          <div className="space-y-2.5">
            {audioMoods.map((m) => (
              <div key={m.mood} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="capitalize font-medium text-slate-700">{m.mood}</span>
                  <span className="text-slate-500">{m.count} tracks • {m.plays} plays</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(m.count / maxMoodCount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Power Admin Actions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">Advanced Admin Controls</h3>
          {hasAdminPermission("manage_algorithms") && (
            <QuickAction icon={Sliders} label="Algorithm Studio & A/B Compare" desc="Strategies, Markov transitions & background jobs" onClick={() => nav("/admin/algorithm")} />
          )}
          {hasAdminPermission("manage_ads") && (
            <QuickAction icon={Megaphone} label="Ads Manager (Audio & Video)" desc="Upload Free-tier ads & tune ad frequency" onClick={() => nav("/admin/ads")} />
          )}
          {hasAdminPermission("manage_plans") && (
            <QuickAction icon={Crown} label="Plans & Subscriptions" desc="Manage pricing packages & inspect revenue" onClick={() => nav("/admin/plans")} />
          )}
          {hasAdminPermission("manage_team") && (
            <QuickAction icon={ShieldCheck} label="Team & RBAC Roles" desc="Add staff users & assign granular roles" onClick={() => nav("/admin/team")} />
          )}
          {hasAdminPermission("manage_content") && (
            <QuickAction icon={UploadCloud} label="Bulk Video Importer & Health" desc="Batch paste YouTube URLs & scan catalog" onClick={() => nav("/admin/tools/bulk-import")} />
          )}
        </div>
      </div>

      {/* Leaderboards */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Top Performing Audio Tracks</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {(analytics?.top_audio || []).map((s, idx) => (
              <div key={s.id} className="flex items-center justify-between py-2">
                <div className="min-w-0">
                  <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-semibold text-slate-900">{s.name}</span>
                  <span className="text-slate-500 ml-1.5">• {s.artist}</span>
                </div>
                <span className="font-mono text-emerald-700 font-semibold shrink-0">
                  {s.play_count} plays ({Math.round((s.avg_completion || 0.8) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Top Performing Videos & Shows</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {(analytics?.top_videos || []).map((v, idx) => (
              <div key={v.id} className="flex items-center justify-between py-2">
                <div className="min-w-0 truncate pr-2">
                  <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-semibold text-slate-900">{v.name}</span>
                  <span className="text-slate-500 ml-1.5 capitalize">• {(v.video_type || "video").replace("_", " ")}</span>
                </div>
                <span className="font-mono text-sky-700 font-semibold shrink-0">
                  {v.play_count} views
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
