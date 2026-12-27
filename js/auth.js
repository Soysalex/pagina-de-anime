import { sb } from "./config.js";

export async function signUpUser(email, password) {
  return sb.auth.signUp({ email, password });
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

export async function fetchUserRole(userId) {
  if (!userId) return null;
  const { data, error } = await sb
    .from("profiles")
    .select("rol")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data?.rol || "user";
}