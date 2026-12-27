import { sb } from "./config.js";

export async function fetchAnimes(searchTerm = "") {
  let query = sb.from("animes").select("*").order("id", { ascending: false });

  if (searchTerm.length > 0) {
    query = query.ilike("titulo", `%${searchTerm}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function fetchEpisodesByAnimeId(animeId) {
  const { data, error } = await sb
    .from("episodios")
    .select("*")
    .eq("anime_id", animeId)
    .order("numero", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createAnime({ titulo, sinopsis, portada_url, generos, estado }) {
  const { data, error } = await sb
    .from("animes")
    .insert([{ titulo, sinopsis, portada_url, generos, estado }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createEpisode({ anime_id, numero, titulo_ep, fuente_tipo, video_ref }) {
  const { data, error } = await sb
    .from("episodios")
    .insert([{ anime_id, numero, titulo_ep, fuente_tipo, video_ref }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateAnime(id, { titulo, sinopsis, portada_url, generos, estado }) {
  const { data, error } = await sb
    .from("animes")
    .update({ titulo, sinopsis, portada_url, generos, estado })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteAnime(id) {
  const { error } = await sb
    .from("animes")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

export async function updateEpisode(id, { numero, titulo_ep, fuente_tipo, video_ref }) {
  const { data, error } = await sb
    .from("episodios")
    .update({ numero, titulo_ep, fuente_tipo, video_ref })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteEpisode(id) {
  const { error } = await sb
    .from("episodios")
    .delete()
    .eq("id", id);

  if (error) throw error;
}