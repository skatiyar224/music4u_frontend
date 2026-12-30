import { getAdminHeaders } from "@/features/admin/lib/adminAuth";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY;
const getHdrs = () => getAdminHeaders();

export default function HomeSectionForm({ initial, onClose, onSaved }) {
  const [title, setTitle] = useState(initial?.title || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [subtitle, setSubtitle] = useState(initial?.subtitle || "");
  const [sort, setSort] = useState(initial?.sort_order ?? 0);
  const [platform, setPlatform] = useState(
    initial?.platform || (initial?.content_source === "youtube" ? "video" : "audio")
  );
  const [matchMode, setMatchMode] = useState(initial?.match_mode || "all");
  const [sortMode, setSortMode] = useState(initial?.sort_mode || "smart");
  const [itemLimit, setItemLimit] = useState(initial?.item_limit ?? 12);

  const save = async () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      subtitle: subtitle.trim(),
      sort_order: Number(sort) || 0,
      platform,
      content_source: platform === "audio" ? "audio" : "youtube",
      match_mode: matchMode,
      sort_mode: sortMode,
      item_limit: Number(itemLimit) || 12,
      is_active: 1,
    };
    if (initial?.id) payload.id = initial.id;

    const route = initial ? "admin.home_section.update" : "admin.home_section.create";

    try {
      const res = await fetch(`${API_BASE}?q=${route}`, {
        method: "POST",
        headers: { ...getHdrs(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Section saved");
        onSaved?.();
        onClose?.();
      } else {
        toast.error(data.message || "Save failed");
      }
    } catch {
      toast.error("Network error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 grid place-items-center z-50 p-4">
      <Card className="w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto bg-white text-slate-900">
        <h3 className="text-lg font-semibold">
          {initial ? "Edit Home Section" : "Add Home Section"}
        </h3>

        <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input placeholder="Slug (optional)" value={slug} onChange={(e) => setSlug(e.target.value)} />
        <Input placeholder="Subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-700">Target Platform</label>
          <select
            className="w-full rounded-md border bg-white px-3 py-2 text-sm"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option value="audio">Audio Platform (Spotify-style songs only)</option>
            <option value="video">Video Platform (YouTube music videos, podcasts, storytelling)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">Match Mode</label>
            <select
              className="w-full rounded-md border bg-white px-3 py-2 text-sm"
              value={matchMode}
              onChange={(e) => setMatchMode(e.target.value)}
            >
              <option value="all">All rules (AND)</option>
              <option value="any">Any rule (OR)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">Ranking Algorithm</label>
            <select
              className="w-full rounded-md border bg-white px-3 py-2 text-sm"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value)}
            >
              <option value="smart">Smart Algorithm (Personalized + MMR)</option>
              <option value="trending">Trending (Plays + Likes + Decay)</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name A–Z</option>
              <option value="duration">Duration</option>
              <option value="random">Random</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input type="number" placeholder="Sort order" value={sort} onChange={(e) => setSort(e.target.value)} />
          <Input type="number" placeholder="Item limit" value={itemLimit} onChange={(e) => setItemLimit(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save</Button>
        </div>
      </Card>
    </div>
  );
}
