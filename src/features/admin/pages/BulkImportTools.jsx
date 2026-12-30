import { getAdminHeaders } from "@/features/admin/lib/adminAuth";
import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UploadCloud, ShieldAlert, CheckCircle2, Youtube, RefreshCw } from "lucide-react";
import { toast } from "sonner";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY;
const getHdrs = () => getAdminHeaders({ "Content-Type": "application/json" });

export default function BulkImportTools() {
  const [rawText, setRawText] = useState(
    "Lex Fridman Tech Episode | https://youtu.be/cdiD-9MMpb0 | Lex Fridman\nMidnight Mystery Story | https://www.youtube.com/watch?v=M7lc1UVf-VE | Slow Storytelling"
  );
  const [videoType, setVideoType] = useState("podcast");
  const [language, setLanguage] = useState("Hindi");
  const [mood, setMood] = useState("focused");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  const [health, setHealth] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(false);

  const loadHealth = async () => {
    setLoadingHealth(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.catalog.health`, { headers: getHdrs() });
      const data = await res.json();
      if (data?.success) setHealth(data.data);
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  const handleBulkImport = async () => {
    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) {
      toast.error("Paste at least one YouTube URL");
      return;
    }

    const items = lines.map((line) => {
      if (line.includes("|")) {
        const [name, url, artist] = line.split("|").map((s) => s.trim());
        return { name, youtube_url: url, artist: artist || undefined };
      }
      return { name: "", youtube_url: line };
    });

    setImporting(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.yt_songs.bulk_import`, {
        method: "POST",
        headers: getHdrs(),
        body: JSON.stringify({ items, video_type: videoType, language, mood }),
      });
      const data = await res.json();
      if (data?.success) {
        setImportResult(data);
        toast.success(data.message || `Imported ${data.created} videos`);
        loadHealth();
      } else {
        toast.error(data?.message || "Bulk import failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 p-2 sm:p-4 text-slate-900">
      {/* Bulk YouTube Importer */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <Youtube className="w-5 h-5 text-red-500" />
            Bulk YouTube Video Importer (Music Videos, Podcasts, Storytelling & More)
          </CardTitle>
          <p className="text-xs text-slate-500">
            Paste one video per line using format: <code className="bg-slate-100 px-1.5 py-0.5 rounded">Title | YouTube URL | Creator</code> (or just raw URLs). Duplicates are automatically skipped.
          </p>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-slate-700">Default Video Format</label>
              <select
                value={videoType}
                onChange={(e) => setVideoType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="music_video">Music Video</option>
                <option value="podcast">Podcast</option>
                <option value="storytelling">Storytelling</option>
                <option value="live_session">Live Session</option>
                <option value="documentary">Documentary</option>
                <option value="educational">Educational</option>
                <option value="comedy">Comedy</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Default Language</label>
              <Input value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-1 bg-white" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Default Mood</label>
              <Input value={mood} onChange={(e) => setMood(e.target.value)} placeholder="focused, calm, romantic" className="mt-1 bg-white" />
            </div>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs outline-none focus:bg-white focus:ring-2 ring-sky-200"
            placeholder="Title | https://youtu.be/VIDEO_ID | Channel Name"
          />

          <div className="flex items-center justify-between gap-3">
            <Button onClick={handleBulkImport} disabled={importing}>
              <UploadCloud className="w-4 h-4 mr-1.5" />
              {importing ? "Importing Batch…" : "Run Bulk Import"}
            </Button>

            {importResult && (
              <div className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Created: {importResult.created} • Skipped Duplicates: {importResult.skipped} • Errors: {importResult.errors?.length || 0}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Catalog Health Inspector */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-500" />
              Catalog Health & Metadata Inspector
            </CardTitle>
            <p className="text-xs text-slate-500">
              Identifies untagged media, broken YouTube embeds, and high-skip tracks that weaken recommendation quality.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadHealth} disabled={loadingHealth}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loadingHealth ? "animate-spin" : ""}`} /> Scan
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          {!health ? (
            <p className="text-xs text-slate-500">Scanning catalog…</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-600">Untagged Audio Songs</p>
                <p className="text-2xl font-bold mt-1">{health.untagged_songs?.length || 0}</p>
                <p className="text-[11px] text-slate-500 mt-1">Missing mood or tags for TF-IDF matching</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-600">Untagged YouTube Videos</p>
                <p className="text-2xl font-bold mt-1">{health.untagged_videos?.length || 0}</p>
                <p className="text-[11px] text-slate-500 mt-1">Add mood/tags for better Video Up Next</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-600">Unavailable Embeds</p>
                <p className="text-2xl font-bold mt-1 text-rose-600">{health.unavailable_videos?.length || 0}</p>
                <p className="text-[11px] text-slate-500 mt-1">Videos flagged unavailable by YouTube player</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
