import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Megaphone, Plus, Trash2, RefreshCw, Headphones, Tv, X } from "lucide-react";
import { toast } from "sonner";
import { getAdminHeaders } from "@/features/admin/lib/adminAuth";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function AdsManager() {
  const [ads, setAds] = useState([]);
  const [settings, setSettings] = useState({ ads_enabled: true, audio_ad_interval: 2, video_ad_interval: 2 });
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [mediaType, setMediaType] = useState("audio");
  const [title, setTitle] = useState("");
  const [advertiser, setAdvertiser] = useState("");
  const [description, setDescription] = useState("");
  const [clickUrl, setClickUrl] = useState("/pricing");
  const [ctaText, setCtaText] = useState("Upgrade Ad-Free");
  const [durationSec, setDurationSec] = useState(15);
  const [skipAfter, setSkipAfter] = useState(5);
  const [priority, setPriority] = useState(6);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.ads.list`, { headers: getAdminHeaders() });
      const data = await res.json();
      if (res.ok && data?.success) {
        setAds(data.ads || []);
        if (data.settings) setSettings(data.settings);
      } else {
        toast.error(data?.message || "Failed to load ads");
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

  const saveSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}?q=admin.ads.settings`, {
        method: "POST",
        headers: getAdminHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (res.ok && data?.success) toast.success("Free-tier ad settings updated!");
      else toast.error(data?.message || "Save failed");
    } catch {
      toast.error("Network error");
    }
  };

  const handleCreateAd = async (e) => {
    e.preventDefault();
    if (!title.trim() || !advertiser.trim()) return toast.error("Title and advertiser required");
    if (mediaType === "audio" && !audioFile) return toast.error("Upload an MP3/WAV audio ad file");
    if (mediaType === "video" && !videoFile && !youtubeUrl.trim()) {
      return toast.error("Upload a video file (MP4) or paste a YouTube URL");
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("advertiser", advertiser.trim());
      fd.append("description", description.trim());
      fd.append("media_type", mediaType);
      fd.append("click_url", clickUrl.trim() || "/pricing");
      fd.append("cta_text", ctaText.trim() || "Learn More");
      fd.append("duration_seconds", String(durationSec));
      fd.append("skippable_after_seconds", String(skipAfter));
      fd.append("priority_weight", String(priority));
      fd.append("is_active", "1");
      if (youtubeUrl.trim()) fd.append("youtube_url", youtubeUrl.trim());
      if (audioFile) fd.append("audio_file", audioFile);
      if (videoFile) fd.append("video_file", videoFile);
      if (bannerFile) fd.append("banner_image", bannerFile);

      const res = await fetch(`${API_BASE}?q=admin.ad.create`, {
        method: "POST",
        headers: getAdminHeaders(),
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        toast.success("Ad campaign uploaded & activated!");
        setOpenModal(false);
        setTitle(""); setAdvertiser(""); setDescription(""); setYoutubeUrl("");
        setAudioFile(null); setVideoFile(null); setBannerFile(null);
        load();
      } else {
        toast.error(data?.message || "Upload failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (ad) => {
    const fd = new FormData();
    fd.append("id", ad.id);
    fd.append("is_active", ad.is_active ? "0" : "1");
    const res = await fetch(`${API_BASE}?q=admin.ad.update`, {
      method: "POST",
      headers: getAdminHeaders(),
      body: fd,
    });
    const data = await res.json();
    if (res.ok && data?.success) load();
  };

  const deleteAd = async (id) => {
    if (!window.confirm("Delete this ad campaign?")) return;
    const res = await fetch(`${API_BASE}?q=admin.ad.delete`, {
      method: "POST",
      headers: getAdminHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (res.ok && data?.success) {
      toast.success("Ad deleted");
      load();
    }
  };

  return (
    <div className="space-y-6 p-2 sm:p-4 text-slate-900">
      {/* Global Free-Tier Ad Settings */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-amber-500" />
              Ads Manager (Free Tier Audio & Video Monetization)
            </CardTitle>
            <p className="text-xs text-slate-500">
              Upload audio spots and video pre-roll ads. Paid subscribers (Plus / Pro / Family) automatically bypass all ads.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button size="sm" onClick={() => setOpenModal(true)}>
              <Plus className="w-4 h-4 mr-1" /> Upload New Ad
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="grid gap-4 sm:grid-cols-4 items-end rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={!!settings.ads_enabled}
                onChange={(e) => setSettings((s) => ({ ...s, ads_enabled: e.target.checked }))}
                className="accent-amber-600 h-4 w-4"
              />
              Enable Free-Tier Ads Globally
            </label>
            <div>
              <label className="text-xs font-medium text-slate-700">Audio Ad Frequency (every N songs)</label>
              <Input
                type="number" min={1} max={20}
                value={settings.audio_ad_interval}
                onChange={(e) => setSettings((s) => ({ ...s, audio_ad_interval: Number(e.target.value) }))}
                className="mt-1 bg-white h-8"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Video Ad Frequency (every N videos)</label>
              <Input
                type="number" min={1} max={20}
                value={settings.video_ad_interval}
                onChange={(e) => setSettings((s) => ({ ...s, video_ad_interval: Number(e.target.value) }))}
                className="mt-1 bg-white h-8"
              />
            </div>
            <Button size="sm" onClick={saveSettings}>Save Ad Settings</Button>
          </div>
        </CardContent>
      </Card>

      {/* Campaigns Table */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left">Campaign</th>
                <th className="px-4 py-2.5 text-left">Module</th>
                <th className="px-4 py-2.5 text-left">Skip / Dur</th>
                <th className="px-4 py-2.5 text-left">Impressions</th>
                <th className="px-4 py-2.5 text-left">Clicks (CTR)</th>
                <th className="px-4 py-2.5 text-left">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ads.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{a.title}</div>
                    <div className="text-xs text-slate-500">{a.advertiser} • CTA: {a.cta_text}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      a.media_type === "audio" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-sky-50 text-sky-700 border border-sky-200"
                    }`}>
                      {a.media_type === "audio" ? <Headphones className="w-3 h-3" /> : <Tv className="w-3 h-3" />}
                      {a.media_type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    Skip: {a.skippable_after_seconds}s / {a.duration_seconds}s
                  </td>
                  <td className="px-4 py-3 font-mono">{a.impressions}</td>
                  <td className="px-4 py-3 font-mono text-emerald-700 font-semibold">
                    {a.clicks} ({a.ctr}%)
                  </td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="outline" onClick={() => toggleActive(a)} className="h-7 text-xs">
                      {a.is_active ? "Active" : "Paused"}
                    </Button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="destructive" onClick={() => deleteAd(a.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Upload Ad Modal */}
      {openModal && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <form onSubmit={handleCreateAd} className="w-full max-w-xl rounded-2xl bg-white p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold">Upload Audio / Video Ad Campaign</h3>
              <button type="button" onClick={() => setOpenModal(false)}><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {["audio", "video"].map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setMediaType(t)}
                  className={`rounded-xl border py-2 text-xs font-bold uppercase ${
                    mediaType === t ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-600"
                  }`}
                >
                  {t === "audio" ? "Audio Ad (Spotify Player)" : "Video Ad (Pre-Roll Player)"}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Campaign Title *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Advertiser / Brand *</label>
                <Input value={advertiser} onChange={(e) => setAdvertiser(e.target.value)} required className="mt-1" />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Ad Copy / Description</label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short tagline shown on ad banner" className="mt-1" />
            </div>

            {mediaType === "audio" ? (
              <div>
                <label className="text-xs font-medium">Audio Spot File (MP3/WAV) *</label>
                <input type="file" accept=".mp3,.wav,.ogg,.m4a" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium">Upload Video Ad File (MP4/WebM)</label>
                  <input type="file" accept=".mp4,.webm,.mov" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
                </div>
                <div>
                  <label className="text-xs font-medium">OR YouTube Ad URL / ID</label>
                  <Input value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtu.be/..." className="mt-1" />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-medium">Sponsor Banner Image (JPG/PNG/WebP)</label>
              <input type="file" accept="image/*" onChange={(e) => setBannerFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Click URL</label>
                <Input value={clickUrl} onChange={(e) => setClickUrl(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">CTA Button Text</label>
                <Input value={ctaText} onChange={(e) => setCtaText(e.target.value)} className="mt-1" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium">Duration (sec)</label>
                <Input type="number" min={5} max={60} value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Skip After (sec)</label>
                <Input type="number" min={0} max={30} value={skipAfter} onChange={(e) => setSkipAfter(Number(e.target.value))} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Priority (1-10)</label>
                <Input type="number" min={1} max={10} value={priority} onChange={(e) => setPriority(Number(e.target.value))} className="mt-1" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Uploading…" : "Publish Ad"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
