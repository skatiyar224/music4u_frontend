import { getAdminHeaders } from "@/features/admin/lib/adminAuth";
import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Eye } from "lucide-react";
import { toast } from "sonner";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY;
const getHdrs = () => getAdminHeaders();

const RULE_FIELDS = [
  "video_type",
  "category_id",
  "sub_category_id",
  "mood",
  "tags",
  "language",
  "year",
  "artist",
  "channel_name",
  "duration_seconds",
  "play_count",
  "keywords",
  "origin",
  "country",
  "type",
  "name",
];

const OPERATORS = ["=", "!=", ">", "<", ">=", "<=", "LIKE", "NOT_LIKE", "IN", "NOT_IN", "BETWEEN"];

export default function SectionRuleEditor({ section, onClose }) {
  if (!section?.id) return null;

  const [rules, setRules] = useState([]);
  const [previewItems, setPreviewItems] = useState([]);
  const [previewing, setPreviewing] = useState(false);

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [selectedSubs, setSelectedSubs] = useState([]);
  const [yearFrom, setYearFrom] = useState("");
  const [language, setLanguage] = useState("");
  const [mood, setMood] = useState("");
  const [videoType, setVideoType] = useState("");
  const [keywords, setKeywords] = useState("");

  const [legacyField, setLegacyField] = useState(section.platform === "video" ? "video_type" : "mood");
  const [legacyOp, setLegacyOp] = useState("=");
  const [legacyValue, setLegacyValue] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}?q=admin.music_categories.list`, { headers: getHdrs() })
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || d.data || []));
  }, []);

  useEffect(() => {
    if (!categoryId) {
      setSubCategories([]);
      return;
    }
    fetch(`${API_BASE}?q=admin.music_sub_categories.list&category_id=${categoryId}`, { headers: getHdrs() })
      .then((r) => r.json())
      .then((d) => setSubCategories(d.sub_categories || d.data || []));
  }, [categoryId]);

  const loadRules = useCallback(async () => {
    const res = await fetch(`${API_BASE}?q=admin.home_section.rules&section_id=${section.id}`, { headers: getHdrs() });
    const data = await res.json();
    setRules(data.rules || []);
  }, [section.id]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const addRule = async (field, operator, value) => {
    await fetch(`${API_BASE}?q=admin.home_section.rule.add`, {
      method: "POST",
      headers: { ...getHdrs(), "Content-Type": "application/json" },
      body: JSON.stringify({ section_id: section.id, field, operator, value }),
    });
  };

  const deleteRule = async (id) => {
    await fetch(`${API_BASE}?q=admin.home_section.rule.delete`, {
      method: "POST",
      headers: { ...getHdrs(), "Content-Type": "application/json" },
      body: JSON.stringify({ id, section_id: section.id }),
    });
    loadRules();
  };

  const runPreview = async () => {
    setPreviewing(true);
    try {
      const res = await fetch(`${API_BASE}?q=admin.home_section.preview`, {
        method: "POST",
        headers: { ...getHdrs(), "Content-Type": "application/json" },
        body: JSON.stringify({
          section_id: section.id,
          platform: section.platform || (section.content_source === "audio" ? "audio" : "video"),
          rules,
          match_mode: section.match_mode || "all",
          sort_mode: section.sort_mode || "smart",
          item_limit: section.item_limit || 12,
        }),
      });
      const data = await res.json();
      setPreviewItems(data.songs || data.data || []);
    } catch {
      toast.error("Preview failed");
    } finally {
      setPreviewing(false);
    }
  };

  const saveAdvancedRules = async () => {
    if (categoryId) await addRule("category_id", "=", categoryId);
    for (const sid of selectedSubs) await addRule("sub_category_id", "=", sid);
    if (yearFrom) await addRule("year", ">=", yearFrom);
    if (language) await addRule("language", "=", language);
    if (mood) await addRule("mood", "=", mood);
    if (videoType) await addRule("video_type", "=", videoType);
    if (keywords) await addRule("keywords", "LIKE", keywords);
    toast.success("Rules saved");
    loadRules();
  };

  const saveLegacyRule = async () => {
    if (!legacyValue.trim()) {
      toast.error("Value required");
      return;
    }
    await addRule(legacyField, legacyOp, legacyValue);
    setLegacyValue("");
    toast.success("Rule added");
    loadRules();
  };

  return (
    <div className="fixed inset-0 bg-black/60 grid place-items-center z-50 p-4">
      <Card className="w-full max-h-[92vh] overflow-y-auto max-w-3xl p-6 space-y-6 bg-white text-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Section Rules — {section.title}</h3>
            <p className="text-xs text-slate-500">
              Platform: <b>{section.platform || "audio"}</b> • Sort: <b>{section.sort_mode || "smart"}</b>
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={runPreview} disabled={previewing}>
            <Eye className="w-4 h-4 mr-1" /> {previewing ? "Testing…" : "Preview Algorithm"}
          </Button>
        </div>

        {/* Existing Rules */}
        <div className="space-y-2">
          <h4 className="font-medium text-sm">Active Rules</h4>
          {rules.length === 0 && <div className="text-sm text-slate-500">No rules yet (matches all items in platform).</div>}
          {rules.map((r) => (
            <div key={r.id} className="flex items-center justify-between border rounded px-3 py-1.5">
              <span className="text-sm font-mono">{r.field} {r.operator} {r.value}</span>
              <Button size="sm" variant="destructive" onClick={() => deleteRule(r.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>

        {/* Preview Results */}
        {previewItems.length > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
            <p className="text-xs font-semibold text-emerald-800">
              Preview Matches ({previewItems.length} ranked results)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
              {previewItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between rounded bg-white px-2.5 py-1 text-xs border">
                  <span className="truncate font-medium">{it.name}</span>
                  <span className="text-[10px] text-slate-500 ml-2 shrink-0">
                    {it._algo_score ? `score ${it._algo_score}` : it.video_type || "audio"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Builder */}
        <div className="border-t pt-4 space-y-4">
          <h4 className="font-medium">Quick Rule Builder</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Category</label>
              <select
                className="w-full border rounded px-2 py-1.5 mt-1 text-sm bg-white"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSelectedSubs([]);
                }}
              >
                <option value="">Any category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            {section.platform === "video" ? (
              <div>
                <label className="text-xs font-medium">Video Type</label>
                <select
                  className="w-full border rounded px-2 py-1.5 mt-1 text-sm bg-white"
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value)}
                >
                  <option value="">Any video type</option>
                  <option value="music_video">Music Video</option>
                  <option value="podcast">Podcast</option>
                  <option value="storytelling">Storytelling</option>
                  <option value="live_session">Live Session</option>
                  <option value="documentary">Documentary</option>
                  <option value="educational">Educational</option>
                  <option value="comedy">Comedy</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium">Mood</label>
                <Input placeholder="chill, romantic, workout, party" value={mood} onChange={(e) => setMood(e.target.value)} className="mt-1" />
              </div>
            )}
          </div>

          {subCategories.length > 0 && (
            <div>
              <label className="text-xs font-medium">Sub Categories</label>
              <div className="grid grid-cols-3 gap-2 mt-1">
                {subCategories.map((sc) => (
                  <label key={sc.id} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={selectedSubs.includes(sc.id)}
                      onChange={() =>
                        setSelectedSubs((prev) =>
                          prev.includes(sc.id) ? prev.filter((x) => x !== sc.id) : [...prev, sc.id]
                        )
                      }
                    />
                    {sc.name}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium">Year From</label>
              <Input value={yearFrom} onChange={(e) => setYearFrom(e.target.value)} placeholder="2020" />
            </div>
            <div>
              <label className="text-xs font-medium">Language</label>
              <Input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Hindi / English" />
            </div>
            <div>
              <label className="text-xs font-medium">Keywords</label>
              <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="lofi, coding" />
            </div>
          </div>

          <Button onClick={saveAdvancedRules}>
            <Plus className="w-4 h-4 mr-1" /> Add Builder Rules
          </Button>
        </div>

        {/* Custom Rule */}
        <div className="border-t pt-4 space-y-3">
          <h4 className="font-medium">Custom Rule</h4>
          <div className="flex gap-2">
            <select value={legacyField} onChange={(e) => setLegacyField(e.target.value)} className="border rounded px-2 py-1 text-sm bg-white">
              {RULE_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <select value={legacyOp} onChange={(e) => setLegacyOp(e.target.value)} className="border rounded px-2 py-1 text-sm bg-white">
              {OPERATORS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <Input placeholder="value (comma-separated for IN / BETWEEN)" value={legacyValue} onChange={(e) => setLegacyValue(e.target.value)} />
            <Button onClick={saveLegacyRule}><Plus className="w-4 h-4" /></Button>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </Card>
    </div>
  );
}
