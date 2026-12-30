import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck, MapPin, Share2, AtSign, LogOut, Pencil, Sparkles, Heart, Headphones, Tv } from "lucide-react";
import Navbar from "../components/Navbar";
import EditProfileModal from "@/features/user/components/EditProfileModal";
import { useUserProfile } from "@/features/user/context/UserProfileContext";
import { usePlaylist } from "../playlists/context/PlaylistContext";
import { logout } from "@/features/auth/lib/auth";
import { fetchUserTasteSummary } from "../services/recommendationApi";
import { fetchMySubscription, cancelMySubscription } from "../services/subscriptionApi";
import { Crown } from "lucide-react";
import { toast } from "sonner";

const Stat = ({ value, label }) => (
  <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-center">
    <div className="text-2xl font-semibold tracking-tight text-white capitalize">{value}</div>
    <div className="text-xs text-white/65 mt-1">{label}</div>
  </div>
);

const ProfilePage = () => {
  const { profile, loading } = useUserProfile();
  const { playlists } = usePlaylist();
  const navigate = useNavigate();

  const [openEdit, setOpenEdit] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [copied, setCopied] = useState(false);
  const [taste, setTaste] = useState(null);
  const [subInfo, setSubInfo] = useState(null);

  useEffect(() => {
    fetchUserTasteSummary().then(setTaste).catch(() => setTaste(null));
    fetchMySubscription().then(setSubInfo).catch(() => setSubInfo(null));
  }, []);

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="text-white">
      <Navbar />
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pb-10">
        {loading ? (
          <div className="mt-6 h-44 w-full rounded-2xl bg-white/5 animate-pulse" />
        ) : (
          <>
            <section className="relative mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
              <div
                className="h-32 sm:h-44 w-full"
                style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.22), rgba(99,102,241,0.18), rgba(0,0,0,0.9))" }}
              />
              <div className="px-5 sm:px-8 pb-6 -mt-10 relative flex flex-col sm:flex-row sm:items-end gap-5">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl ring-4 ring-black overflow-hidden bg-white/10 grid place-items-center text-3xl font-bold shrink-0">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    (profile.name || "U").slice(0, 1).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-4xl font-bold truncate">{profile.name}</h1>
                    {profile.verified && <BadgeCheck size={20} className="text-blue-400" />}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-white/70">
                    {profile.username && <span className="inline-flex items-center gap-1"><AtSign size={14} />{profile.username}</span>}
                    {profile.email && <span className="text-white/55">{profile.email}</span>}
                    {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={14} />{profile.location}</span>}
                  </div>
                  {profile.bio && <p className="mt-2 text-sm text-white/80">{profile.bio}</p>}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setOpenEdit(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/15">
                    <Pencil size={15} /> Edit
                  </button>
                  <button onClick={copyLink} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10">
                    <Share2 size={15} /> {copied ? "Copied!" : "Share"}
                  </button>
                  <button onClick={doLogout} disabled={loggingOut} className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20">
                    <LogOut size={15} /> {loggingOut ? "Logging out…" : "Logout"}
                  </button>
                </div>
              </div>
            </section>

            {/* Stats Grid */}
            <section className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat value={playlists.length} label="Playlists" />
              <Stat value={taste?.audio?.liked_count ?? 0} label="Liked Audio" />
              <Stat value={taste?.video?.liked_count ?? 0} label="Liked Videos" />
              <Stat value={(taste?.audio?.total_plays ?? 0) + (taste?.video?.total_plays ?? 0)} label="Total Streams" />
            </section>


            {/* Active Subscription & Billing Card */}
            <section className="mt-6 rounded-2xl border border-white/10 bg-gradient-to-r from-emerald-500/10 via-white/[0.04] to-purple-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Crown className="h-4 w-4" /> Membership & Ads Status
                </div>
                <h3 className="mt-1 text-xl font-bold capitalize">
                  Music4U {subInfo?.plan_slug || "Free"} Plan
                </h3>
                <p className="text-xs text-white/65 mt-0.5">
                  {subInfo?.ad_free
                    ? `100% Ad-Free Audio & Video active${subInfo.subscription?.expires_at ? ` until ${new Date(subInfo.subscription.expires_at).toLocaleDateString()}` : ""}.`
                    : "Free tier includes Audio & Video sponsored ads. Upgrade anytime for zero ads & lossless audio."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => navigate("/pricing")}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-black hover:bg-white/90"
                >
                  {subInfo?.ad_free ? "Change Plan" : "Upgrade to Ad-Free"}
                </button>
                {subInfo?.ad_free && (
                  <button
                    onClick={async () => {
                      if (!window.confirm("Cancel your paid subscription and revert to Free tier?")) return;
                      await cancelMySubscription();
                      toast.success("Subscription cancelled");
                      fetchMySubscription().then(setSubInfo);
                    }}
                    className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10"
                  >
                    Cancel Plan
                  </button>
                )}
              </div>
            </section>

            {/* Personal Taste DNA (Algorithmic Insights) */}
            {taste && (
              <section className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Headphones className="h-4 w-4 text-emerald-400" />
                    <span>Your Audio Taste DNA</span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl bg-black/40 p-3 border border-white/10">
                      <p className="text-white/50">Top Mood</p>
                      <p className="mt-1 font-bold capitalize text-emerald-300">{taste.audio.top_mood}</p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-3 border border-white/10">
                      <p className="text-white/50">Top Language</p>
                      <p className="mt-1 font-bold capitalize">{taste.audio.top_language}</p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-3 border border-white/10">
                      <p className="text-white/50">Top Artist</p>
                      <p className="mt-1 font-bold truncate capitalize">{taste.audio.top_artist}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Tv className="h-4 w-4 text-cyan-400" />
                    <span>Your Video Taste DNA</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-black/40 p-3 border border-white/10">
                      <p className="text-white/50">Favorite Format</p>
                      <p className="mt-1 font-bold capitalize text-cyan-300">
                        {(taste.video.top_format || "music_video").replace("_", " ")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-3 border border-white/10">
                      <p className="text-white/50">Top Creator</p>
                      <p className="mt-1 font-bold truncate capitalize">{taste.video.top_creator}</p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => navigate("/liked")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-semibold hover:bg-white/15"
              >
                <Heart className="h-4 w-4 text-emerald-400" /> Open Liked Collection
              </button>
              <button
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4 text-cyan-400" /> Explore Daily Mixes
              </button>
            </div>
          </>
        )}
      </div>

      <EditProfileModal open={openEdit} onClose={() => setOpenEdit(false)} />
    </div>
  );
};

export default ProfilePage;
