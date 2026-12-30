import { requestJSON } from "./httpClient";
import { getCurrentUserId } from "@/features/music/lib/session";
import { toPublicUrl } from "@/features/music/lib/media";

export async function fetchNextAd(platform = "audio") {
  const uid = getCurrentUserId();
  const data = await requestJSON("ads.next", {
    params: { platform, user_id: uid || undefined },
  });
  if (!data?.show_ad || !data?.ad) {
    return { show_ad: false, ad_free: !!data?.ad_free, interval: data?.interval || 2, ad: null };
  }
  const ad = data.ad;
  return {
    show_ad: true,
    ad_free: false,
    interval: data.interval || 2,
    ad: {
      ...ad,
      audio_url: ad.audio_file_path ? toPublicUrl(ad.audio_file_path) : null,
      video_url: ad.video_file_path ? toPublicUrl(ad.video_file_path) : null,
      banner_url: ad.banner_url ? toPublicUrl(ad.banner_url) : null,
    },
  };
}

export async function trackAdEvent(adId, event = "impression") {
  if (!adId) return;
  try {
    await requestJSON("ads.event", {
      method: "POST",
      body: { ad_id: String(adId), event },
    });
  } catch {}
}
