import { sb } from "./config.js";

const SUPABASE_BUCKET = "videos";

/**
 * Sube un archivo .mp4 al proveedor actual (hoy: Supabase Storage).
 * Mañana puedes cambiar la implementación aquí para usar R2 o un backend propio.
 */
export async function uploadEpisodeVideo(file, animeId, epNumber) {
  const cleanExt = (file.name.split(".").pop() || "mp4").toLowerCase();
  const path = `animes/${animeId}/ep_${epNumber}_${Date.now()}.${cleanExt}`;

  const { error } = await sb.storage
    .from(SUPABASE_BUCKET)
    .upload(path, file, {
      contentType: file.type || "video/mp4",
      upsert: false
    });

  if (error) throw error;

  return {
    fuente_tipo: "supabase",
    video_ref: path
  };
}

/**
 * Convierte (fuente_tipo, video_ref) en una URL lista para el reproductor <video>.
 */
export function resolveVideoUrl(ep) {
  if (!ep || !ep.video_ref) return "";

  if (ep.fuente_tipo === "supabase") {
    const { data } = sb.storage.from(SUPABASE_BUCKET).getPublicUrl(ep.video_ref);
    return data?.publicUrl || "";
  }

  // Si es URL directa (externo / r2 / cdn), se usa tal cual
  if (ep.video_ref.startsWith("http://") || ep.video_ref.startsWith("https://")) {
    return ep.video_ref;
  }

  return "";
}

export async function deleteEpisodeVideoIfNeeded(ep) {
  if (!ep || ep.fuente_tipo !== "supabase" || !ep.video_ref) return;

  const { error } = await sb.storage
    .from(SUPABASE_BUCKET)
    .remove([ep.video_ref]);

  if (error) throw error;
}