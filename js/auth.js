import { sb } from "./config.js";

export async function signUpUser({ nombre, email, password }) {
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: {
        nombre,
        username: nombre
      }
    }
  });

  if (error) {
    return { data, error };
  }

  // Si la sesión ya viene activa (confirmación de correo desactivada), guardamos el perfil de inmediato
  if (data?.user && data?.session) {
    await saveUserProfile({
      id: data.user.id,
      username: nombre,
      email
    });
  }

  return { data, error: null };
}

export async function saveUserProfile({ id, username, email, rol }) {
  if (!id) return null;

  const payload = { id };
  if (typeof username === "string" && username.trim()) {
    payload.username = username.trim();
  }
  if (typeof email === "string" && email.trim()) {
    payload.email = email.trim();
  }
  if (typeof rol === "string" && rol.trim()) {
    payload.rol = rol.trim();
  }

  const { data, error } = await sb
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("id, username, email, rol")
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function signInUser(email, password) {
  return sb.auth.signInWithPassword({ email, password });
}

export async function signOutUser() {
  return sb.auth.signOut();
}

export async function sendPasswordReset(email, redirectTo) {
  return sb.auth.resetPasswordForEmail(email, { redirectTo });
}

export async function updateUserPassword(password) {
  return sb.auth.updateUser({ password });
}

export async function getCurrentSession() {
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthChange(callback) {
  return sb.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
}

export async function fetchUserProfile(userId) {
  if (!userId) return null;
  const { data, error } = await sb
    .from("profiles")
    .select("id, username, email, rol")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function fetchUserRole(userId) {
  const profile = await fetchUserProfile(userId);
  return profile?.rol || "user";
}