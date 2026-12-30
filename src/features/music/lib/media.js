import { API_BASE } from "./api";

/**
 * Build a public URL from a DB path/filename.
 * Handles:
 *  - absolute URLs (returned as-is)
 *  - paths starting with "public/..." (just prefix API_BASE)
 *  - paths starting with "uploads|images|storage|assets/..." (root under /public)
 *  - bare filenames → routes by prefix:
 *      song_img_*    -> /uploads/songs_img/...
 *      album_img_*   -> /uploads/album_img/...
 *    (fallback -> /uploads/...)
 */
export const toPublicUrl = (path) => {
  if (!path) return "";
  let p = String(path).trim();

  // Absolute URL? leave as-is
  if (/^https?:\/\//i.test(p)) return p;

  // Normalize leading slashes
  p = p.replace(/^\/+/, "");

  // Legacy PHP "public/..." paths → strip public/ for Node static
  if (p.startsWith("public/")) {
    p = p.replace(/^public\//, "");
  }

  // Already a known public subfolder → just add /public
  if (/^(uploads|images|storage|assets)\//i.test(p)) {
    return `${API_BASE}/${p}`.replace(/(?<!:)\/{2,}/g, "/");
  }

  // Bare filename: choose subfolder by filename convention
  const lower = p.toLowerCase();
  let folder = "uploads"; // default

  if (lower.startsWith("song_img_")) {
    folder = "uploads/songs_img";
  } else if (lower.startsWith("album_img_")) {
    folder = "uploads/album_img";
  }

  return `${API_BASE}/${folder}/${p}`.replace(/(?<!:)\/{2,}/g, "/");
};
