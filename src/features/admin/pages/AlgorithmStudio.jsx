import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sliders, Play, RotateCcw, Zap, Sparkles, Database, GitCompare, Cpu } from "lucide-react";
import { toast } from "sonner";
import { getAdminHeaders } from "@/features/admin/lib/adminAuth";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const SliderRow = ({ label, desc, value, min = 0, max = 1, step = 0.02, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-slate-800">{label}</span>
      <span className="font-mono font-semibold text-sky-700">{Number(value ?? 0).toFixed(2)}</span>
    </div>
    <input
      type="range" min={min} max={max} step={step} value={value ?? 0}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-sky-600 cursor-pointer"
    />
    {desc && <p className="text-[11px] text-slate-500">{desc}</p>}
  </div>
);

export default function AlgorithmStudio() {
  const [config, setConfig] = useState(null);
  const [strategies, setStrategies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [cacheStats, setCacheStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningJob, setRunningJob] = useState("");

  // A/B Comparator & Simulator state
  const [simPlatform, setSimPlatform] = useState("audio");
  const [users, setUsers] = useState([]);
  const [songs, setSongs] = useState([]);
  const [videos, setVideos] = useState([]);
  const [simUserId, setSimUserId] = useState("");
  const [simSeedId, setSimSeedId] = useState("");
  const [stratA, setStratA] = useState("hybrid_ensemble");
  const [stratB, setStratB] = useState("markov_sequential");
  const [abResult, setAbResult] = useState(null);
  const [comparing, setComparing] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const hdrs = getAdminHeaders();
      const [cfgRes, uRes, sRes, vRes] = await Promise.all([
        fetch(`${API_BASE}?q=admin.algorithm.get`, { headers: hdrs }).then((r) => r.json()),
        fetch(`${API_BASE}?q=admin.users.list`, { headers: hdrs }).then((r) => r.json()).catch(() => ({ users: [] })),
        fetch(`${API_BASE}?q=admin.songs.list`, { headers: hdrs }).then((r) => r.json()),
        fetch(`${API_BASE}?q=admin.yt_songs.list`, { headers: hdrs }).then((r) => r.json()),
      ]);
      if (cfgRes?.success) {
        setConfig(cfgRes.config);
        setStrategies(cfgRes.strategies || []);
        setJobs(cfgRes.jobs || []);
        setCacheStats(cfgRes.cache);
      }
      setUsers(uRes?.users || uRes?.data || []);
      setSongs(sRes?.songs || sRes?.data || []);
      setVideos(vRes?.videos || vRes?.songs || vRes?.data || []);
    } catch {
      toast.error("Failed to load Algorithm Studio");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const applyStrategyPreset = (key) => {
    const s = strategies.find((x) => x.key === key);
    if (!s) return;
    setConfig((c) => ({
      ...c,
      active_strategy: key,
      rec_weights: { ...s.rec_weights },
      mmr_lambda: s.mmr_lambda,
    }));
    toast.info(`Loaded preset: ${s.label} (Click Save to apply live)`);
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.algorithm.update`, {
        method: "POST",
        headers: getAdminHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (data?.success) {
        setConfig(data.config);
        toast.success("Algorithm strategy & weights applied live!");
      } else {
        toast.error(data?.message || "Save failed");
      }
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = async () => {
    if (!window.confirm("Reset all algorithm weights to factory defaults?")) return;
    const res = await fetch(`${API_BASE}?q=admin.algorithm.reset`, { method: "POST", headers: getAdminHeaders() });
    const data = await res.json();
    if (data?.success) {
      setConfig(data.config);
      toast.success("Reset to factory defaults");
    }
  };

  const triggerJob = async (jobType) => {
    setRunningJob(jobType);
    try {
      const res = await fetch(`${API_BASE}?q=admin.processing.run`, {
        method: "POST",
        headers: getAdminHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ job_type: jobType }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success(`Job "${jobType}" completed in ${data.job?.duration_ms || 0}ms!`);
        loadAll();
      } else {
        toast.error(data?.message || "Job failed");
      }
    } finally {
      setRunningJob("");
    }
  };

  const runABCompare = async () => {
    setComparing(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.algorithm.compare`, {
        method: "POST",
        headers: getAdminHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          platform: simPlatform,
          user_id: simUserId || null,
          seed_id: simSeedId || null,
          strategy_a: stratA,
          strategy_b: stratB,
          limit: 8,
        }),
      });
      const data = await res.json();
      if (data?.success) setAbResult(data);
      else toast.error(data?.message || "Comparison failed");
    } finally {
      setComparing(false);
    }
  };

  if (loading || !config) return <div className="p-6 text-slate-600">Loading Algorithm Studio…</div>;

  const seedPool = simPlatform === "audio" ? songs : videos;

  return (
    <div className="space-y-6 p-2 sm:p-4 text-slate-900">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 mb-1.5">
            <Sliders className="w-3.5 h-3.5" /> Deterministic Multi-Strategy Engine
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Algorithm Studio & Processing Center</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Switch recommendation strategies, enforce consistent deterministic rankings, run background Markov/Score jobs, and A/B test live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={resetDefaults} className="bg-white">
            <RotateCcw className="w-4 h-4 mr-1.5" /> Reset
          </Button>
          <Button onClick={saveConfig} disabled={saving}>
            {saving ? "Applying…" : "Save & Apply Live"}
          </Button>
        </div>
      </div>

      {/* 5 Selectable Algorithm Strategies */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="text-base">Active Recommendation Strategy</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {strategies.map((s) => {
            const active = config.active_strategy === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => applyStrategyPreset(s.key)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-sky-500 bg-sky-50 ring-2 ring-sky-200"
                    : "border-slate-200 bg-slate-50 hover:bg-white"
                }`}
              >
                <p className="text-xs font-bold text-slate-900">{s.label}</p>
                <p className="text-[11px] text-slate-600 mt-1 leading-snug">{s.description}</p>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Weights & Consistency Sliders */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3 border-b border-slate-100"><CardTitle className="text-base">Autoplay & Radio Weights</CardTitle></CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            <SliderRow label="TF-IDF Content Similarity" value={config.rec_weights.content_similarity} onChange={(v) => setConfig((c) => ({ ...c, rec_weights: { ...c.rec_weights, content_similarity: v } }))} />
            <SliderRow label="Audio Feature / Format Match" value={config.rec_weights.audio_feature_similarity} onChange={(v) => setConfig((c) => ({ ...c, rec_weights: { ...c.rec_weights, audio_feature_similarity: v } }))} />
            <SliderRow label="Markov Sequential Transitions" desc="Learned track-to-track session flow" value={config.rec_weights.markov_transition} onChange={(v) => setConfig((c) => ({ ...c, rec_weights: { ...c.rec_weights, markov_transition: v } }))} />
            <SliderRow label="Item-Item Collaborative" value={config.rec_weights.collaborative} onChange={(v) => setConfig((c) => ({ ...c, rec_weights: { ...c.rec_weights, collaborative: v } }))} />
            <SliderRow label="User Taste Affinity" value={config.rec_weights.user_affinity} onChange={(v) => setConfig((c) => ({ ...c, rec_weights: { ...c.rec_weights, user_affinity: v } }))} />
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3 border-b border-slate-100"><CardTitle className="text-base">Consistency, Diversity & Bayesian</CardTitle></CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            <label className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs">
              <div>
                <p className="font-bold text-emerald-900">Deterministic Consistency Mode</p>
                <p className="text-[11px] text-emerald-700">Seeded rankings stay 100% consistent across refreshes</p>
              </div>
              <input
                type="checkbox"
                checked={!!config.deterministic_mode}
                onChange={(e) => setConfig((c) => ({ ...c, deterministic_mode: e.target.checked }))}
                className="accent-emerald-600 h-4 w-4"
              />
            </label>

            <SliderRow label="MMR Diversity Lambda (λ)" value={config.mmr_lambda} min={0.4} max={0.96} onChange={(v) => setConfig((c) => ({ ...c, mmr_lambda: v }))} />
            <SliderRow label="Bayesian Prior Smoothing (m)" desc="Prevents 1-play cold tracks from skewing rankings" value={config.bayesian_prior_m ?? 15} min={1} max={50} step={1} onChange={(v) => setConfig((c) => ({ ...c, bayesian_prior_m: v }))} />
            <SliderRow label="Max Creator per Window" value={config.max_creator_per_window} min={1} max={5} step={1} onChange={(v) => setConfig((c) => ({ ...c, max_creator_per_window: v }))} />

            {cacheStats && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <span className="font-semibold flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-sky-600" /> Cache Hit Rate: {cacheStats.hit_rate}%</span>
                <span className="text-slate-500"> ({cacheStats.entries} cached keys)</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Background Processing Pipeline Runner */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-base flex items-center gap-2"><Cpu className="w-4 h-4 text-sky-600" /> Background Processing Jobs</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-2.5">
            {[
              { id: "full_pipeline", label: "Run Full Processing Pipeline", desc: "Scores + Markov Graph + Auto-Tag + Cleanup" },
              { id: "recalculate_scores", label: "Recalculate Engagement Scores", desc: "Recompute Bayesian popularity & completion" },
              { id: "rebuild_markov_graph", label: "Rebuild Markov Transition Graph", desc: "Learn sequential edges from playlists" },
              { id: "auto_enrich_metadata", label: "Auto-Enrich Untagged Media", desc: "Infer missing moods & tags automatically" },
              { id: "cleanup_expired", label: "Cleanup Expired Tokens & Subs", desc: "Downgrade expired plans & purge tokens" },
            ].map((j) => (
              <button
                key={j.id}
                type="button"
                disabled={!!runningJob}
                onClick={() => triggerJob(j.id)}
                className="w-full flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:bg-sky-50 hover:border-sky-300 transition disabled:opacity-50"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">{j.label}</p>
                  <p className="text-[10px] text-slate-500">{j.desc}</p>
                </div>
                <Zap className={`w-4 h-4 text-amber-500 shrink-0 ${runningJob === j.id ? "animate-spin" : ""}`} />
              </button>
            ))}

            {jobs.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1 max-h-32 overflow-y-auto">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Recent Job Runs</p>
                {jobs.slice(0, 5).map((jb) => (
                  <div key={jb.id} className="flex justify-between text-[11px] text-slate-600">
                    <span className="font-mono">{jb.job_type}</span>
                    <span className="text-emerald-700 font-semibold">{jb.duration_ms}ms</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Side-by-Side A/B Strategy Comparator */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-base flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-sky-600" />
            Side-by-Side A/B Algorithm Comparator (Explainable Scoring & Diversity Metrics)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <div className="grid gap-2.5 md:grid-cols-6">
            <select value={simPlatform} onChange={(e) => { setSimPlatform(e.target.value); setSimSeedId(""); }} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="audio">Audio Platform</option>
              <option value="video">Video Platform</option>
            </select>
            <select value={simUserId} onChange={(e) => setSimUserId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="">Guest User</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <select value={simSeedId} onChange={(e) => setSimSeedId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="">Seed Item (Optional)</option>
              {seedPool.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
            </select>
            <select value={stratA} onChange={(e) => setStratA(e.target.value)} className="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-2 text-xs font-semibold">
              {strategies.map((s) => <option key={s.key} value={s.key}>A: {s.label}</option>)}
            </select>
            <select value={stratB} onChange={(e) => setStratB(e.target.value)} className="rounded-lg border border-purple-300 bg-purple-50 px-2.5 py-2 text-xs font-semibold">
              {strategies.map((s) => <option key={s.key} value={s.key}>B: {s.label}</option>)}
            </select>
            <Button onClick={runABCompare} disabled={comparing} size="sm">
              <Play className="w-3.5 h-3.5 mr-1" /> {comparing ? "Comparing…" : "Compare A/B"}
            </Button>
          </div>

          {abResult && (
            <div className="grid gap-4 lg:grid-cols-2">
              {[
                { side: abResult.strategy_a, color: "border-sky-200 bg-sky-50/40", tag: "Strategy A" },
                { side: abResult.strategy_b, color: "border-purple-200 bg-purple-50/40", tag: "Strategy B" },
              ].map(({ side, color, tag }) => (
                <div key={tag} className={`rounded-xl border p-4 space-y-3 ${color}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold">{tag}: {side.label}</p>
                    <div className="flex gap-2 text-[11px] font-mono">
                      <span className="rounded bg-white px-2 py-0.5 border">Avg: {side.metrics.avg_score}</span>
                      <span className="rounded bg-white px-2 py-0.5 border">Diversity: {Math.round(side.metrics.creator_diversity * 100)}%</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {side.items.map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs border border-slate-200">
                        <div className="min-w-0 pr-2">
                          <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                          <span className="font-semibold text-slate-900">{item.name}</span>
                          <span className="text-slate-500 ml-1">• {item.artist || item.channel_name}</span>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-emerald-700 shrink-0">
                          {item.match_score} (M:{item.score_breakdown?.markov_transition ?? 0})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
