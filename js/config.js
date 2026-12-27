import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://acdnsuldhjogimlyhrze.supabase.co";
export const SUPABASE_KEY = "sb_publishable_Dh5X_nok7cmcFkHOHT5RRg_GvvNmR3R";

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);