import {
  signUpUser,
  saveUserProfile,
  signInUser,
  signOutUser,
  sendPasswordReset,
  updateUserPassword,
  getCurrentSession,
  fetchUserProfile,
  onAuthChange
} from "./auth.js";
import {
  fetchAnimes,
  fetchEpisodesByAnimeId,
  createAnime,
  updateAnime,
  deleteAnime,
  createEpisode,
  updateEpisode,
  deleteEpisode
} from "./catalog.js";
import {
  uploadEpisodeVideo,
  resolveVideoUrl,
  deleteEpisodeVideoIfNeeded
} from "./storage.js";
import {
  setMsg,
  openAuthPanel,
  closeAuthPanel,
  renderAuthState,
  populateAnimeSelect,
  syncEpisodeSourceInputs,
  toggleRecoveryForm,
  openEditAnimeForm,
  openEditEpisodeForm,
  closeEditForms,
  renderAnimes,
  renderAnimeDetail,
  playEpisodeInPlayer,
  showCatalogView
} from "./ui.js";

const formLogin = document.getElementById("form-login");
const formRegister = document.getElementById("form-register");
const loginEmailInput = document.getElementById("login-email");
const loginPasswordInput = document.getElementById("login-password");
const regNombreInput = document.getElementById("reg-nombre");
const regEmailInput = document.getElementById("reg-email");
const regPasswordInput = document.getElementById("reg-password");
const nuevaPasswordInput = document.getElementById("nueva-password");

const busquedaInput = document.getElementById("busqueda");
const resultadosEl = document.getElementById("resultados");
const listaEpisodiosEl = document.getElementById("lista-episodios");

const formNuevoAnime = document.getElementById("form-nuevo-anime");
const formNuevoEpisodio = document.getElementById("form-nuevo-episodio");
const formEditarAnime = document.getElementById("form-editar-anime");
const formEditarEpisodio = document.getElementById("form-editar-episodio");

const epFuenteTipoEl = document.getElementById("ep-fuente-tipo");
const epVideoFileEl = document.getElementById("ep-video-file");
const epVideoRefEl = document.getElementById("ep-video-ref");

let cachedAnimes = [];
let cachedEpisodes = [];
let activeAnime = null;
let currentProfile = null;
let currentRole = null;

function hasStaffRole() {
  return currentRole === "admin" || currentRole === "editor";
}

async function syncSessionAndProfile(session) {
  if (!session?.user) {
    currentProfile = null;
    currentRole = null;
    renderAuthState(null, null);
    return;
  }

  try {
    let profile = await fetchUserProfile(session.user.id);
    const metaNombre =
      session.user.user_metadata?.nombre ||
      session.user.user_metadata?.username ||
      "";
    const correo = session.user.email || "";

    // Si el perfil aún no tiene correo o nombre guardado (por ejemplo, tras confirmar correo), lo completamos
    if (!profile?.email && correo || (!profile?.username && metaNombre)) {
      profile = await saveUserProfile({
        id: session.user.id,
        username: profile?.username || metaNombre || undefined,
        email: profile?.email || correo || undefined
      });
    }

    currentProfile = profile;
    currentRole = profile?.rol || "user";
  } catch (err) {
    currentProfile = { email: session.user.email, rol: "user" };
    currentRole = "user";
    setMsg(`Aviso de perfil: ${err.message}`);
  }

  renderAuthState(session, currentProfile);
}

async function handleRegister(event) {
  event.preventDefault();
  const nombre = regNombreInput.value.trim();
  const email = regEmailInput.value.trim();
  const password = regPasswordInput.value;

  if (!nombre || !email || !password) {
    setMsg("Completa tu nombre, correo y contraseña.");
    return;
  }

  try {
    const { data, error } = await signUpUser({ nombre, email, password });
    if (error) {
      setMsg(`Error: ${error.message}`);
      return;
    }

    setMsg(
      data.session
        ? `Cuenta creada. ¡Bienvenido, ${nombre}!`
        : "Registro enviado. Revisa tu correo para confirmar tu cuenta."
    );

    const session = await getCurrentSession();
    await syncSessionAndProfile(session);
    await handleSearch();
  } catch (err) {
    setMsg(`Fallo inesperado: ${err.message}`);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const email = loginEmailInput.value.trim();
  const password = loginPasswordInput.value;

  if (!email || !password) {
    setMsg("Escribe tu correo y contraseña.");
    return;
  }

  try {
    const { data, error } = await signInUser(email, password);
    if (error) {
      setMsg(`Error: ${error.message}`);
      return;
    }
    setMsg("Sesión iniciada.");
    await syncSessionAndProfile(data.session);
    await handleSearch();
  } catch (err) {
    setMsg(`Fallo inesperado: ${err.message}`);
  }
}

async function handleLogout() {
  try {
    await signOutUser();
    setMsg("Sesión cerrada.");
    await syncSessionAndProfile(null);
    await handleSearch();
  } catch (err) {
    setMsg(`Error al cerrar sesión: ${err.message}`);
  }
}

async function handleResetRequest() {
  const email = loginEmailInput.value.trim();
  if (!email) {
    setMsg("Escribe primero tu correo en el campo de iniciar sesión.");
    return;
  }

  try {
    const { error } = await sendPasswordReset(email, window.location.href);
    setMsg(
      error
        ? `Error: ${error.message}`
        : "Te enviamos un enlace de recuperación a tu correo."
    );
  } catch (err) {
    setMsg(`Fallo al enviar el correo: ${err.message}`);
  }
}

async function handleSaveNewPassword() {
  const password = nuevaPasswordInput.value;
  if (!password || password.length < 6) {
    setMsg("La nueva contraseña debe tener al menos 6 caracteres.");
    return;
  }

  try {
    const { error } = await updateUserPassword(password);
    if (error) {
      setMsg(`Error: ${error.message}`);
      return;
    }
    toggleRecoveryForm(false);
    setMsg("Contraseña actualizada. Ya puedes usarla para entrar.");
    const session = await getCurrentSession();
    await syncSessionAndProfile(session);
  } catch (err) {
    setMsg(`Fallo al actualizar: ${err.message}`);
  }
}

async function handleSearch() {
  const texto = busquedaInput.value.trim();
  try {
    const animes = await fetchAnimes(texto);
    cachedAnimes = animes;
    populateAnimeSelect(animes);
    renderAnimes(animes, "", currentRole);
  } catch (err) {
    renderAnimes([], `Error al consultar animes: ${err.message}`, currentRole);
  }
}

async function handleCreateAnime(event) {
  event.preventDefault();
  if (!hasStaffRole()) {
    setMsg("No tienes permisos para agregar animes.");
    return;
  }

  const titulo = document.getElementById("anime-titulo").value.trim();
  const portada_url = document.getElementById("anime-portada").value.trim() || null;
  const estado = document.getElementById("anime-estado").value;
  const generosTexto = document.getElementById("anime-generos").value.trim();
  const sinopsis = document.getElementById("anime-sinopsis").value.trim() || null;
  const generos = generosTexto
    ? generosTexto.split(",").map((g) => g.trim()).filter(Boolean)
    : [];

  if (!titulo) {
    setMsg("El título del anime es obligatorio.");
    return;
  }

  try {
    await createAnime({ titulo, sinopsis, portada_url, generos, estado });
    formNuevoAnime.reset();
    setMsg(`Anime "${titulo}" guardado en el catálogo.`);
    await handleSearch();
  } catch (err) {
    setMsg(`Error al guardar anime: ${err.message}`);
  }
}

async function handleUpdateAnime(event) {
  event.preventDefault();
  if (!hasStaffRole()) {
    setMsg("No tienes permisos para editar animes.");
    return;
  }

  const id = Number(document.getElementById("edit-anime-id").value);
  const titulo = document.getElementById("edit-anime-titulo").value.trim();
  const portada_url = document.getElementById("edit-anime-portada").value.trim() || null;
  const estado = document.getElementById("edit-anime-estado").value;
  const generosTexto = document.getElementById("edit-anime-generos").value.trim();
  const sinopsis = document.getElementById("edit-anime-sinopsis").value.trim() || null;
  const generos = generosTexto
    ? generosTexto.split(",").map((g) => g.trim()).filter(Boolean)
    : [];

  if (!id || !titulo) {
    setMsg("Faltan datos para editar el anime.");
    return;
  }

  try {
    const updated = await updateAnime(id, { titulo, sinopsis, portada_url, generos, estado });
    closeEditForms();
    setMsg(`Anime "${updated.titulo}" actualizado.`);
    await handleSearch();
    if (activeAnime?.id === id) {
      activeAnime = updated;
      renderAnimeDetail(activeAnime, cachedEpisodes, "", currentRole);
    }
  } catch (err) {
    setMsg(`Error al actualizar anime: ${err.message}`);
  }
}

async function handleDeleteAnime(animeId) {
  if (!hasStaffRole()) {
    setMsg("No tienes permisos para borrar animes.");
    return;
  }

  const anime = cachedAnimes.find((item) => item.id === animeId);
  const nombre = anime?.titulo || `#${animeId}`;
  if (!window.confirm(`¿Seguro que quieres borrar "${nombre}"? También se eliminarán sus episodios.`)) {
    return;
  }

  try {
    await deleteAnime(animeId);
    setMsg(`Anime "${nombre}" borrado.`);
    if (activeAnime?.id === animeId) {
      activeAnime = null;
      cachedEpisodes = [];
    }
    await handleSearch();
  } catch (err) {
    setMsg(`Error al borrar anime: ${err.message}`);
  }
}

async function handleCreateEpisode(event) {
  event.preventDefault();
  if (!hasStaffRole()) {
    setMsg("No tienes permisos para agregar episodios.");
    return;
  }

  const anime_id = Number(document.getElementById("ep-anime-select").value);
  const numero = Number(document.getElementById("ep-numero").value);
  const titulo_ep = document.getElementById("ep-titulo").value.trim() || null;
  let fuente_tipo = epFuenteTipoEl.value;
  let video_ref = epVideoRefEl.value.trim() || null;

  if (!anime_id || !numero) {
    setMsg("Selecciona un anime y escribe el número de episodio.");
    return;
  }

  try {
    if (fuente_tipo === "supabase") {
      const file = epVideoFileEl.files?.[0];
      if (!file) {
        setMsg("Selecciona un archivo .mp4 desde tu dispositivo.");
        return;
      }
      setMsg("Subiendo video... espera a que termine.");
      const uploaded = await uploadEpisodeVideo(file, anime_id, numero);
      fuente_tipo = uploaded.fuente_tipo;
      video_ref = uploaded.video_ref;
    }

    await createEpisode({ anime_id, numero, titulo_ep, fuente_tipo, video_ref });
    formNuevoEpisodio.reset();
    syncEpisodeSourceInputs();
    setMsg(`Episodio ${numero} guardado y listo para reproducir.`);

    if (activeAnime?.id === anime_id) {
      cachedEpisodes = await fetchEpisodesByAnimeId(anime_id);
      renderAnimeDetail(activeAnime, cachedEpisodes, "", currentRole);
    }
  } catch (err) {
    setMsg(`Error al guardar episodio: ${err.message}`);
  }
}

async function handleUpdateEpisode(event) {
  event.preventDefault();
  if (!hasStaffRole()) {
    setMsg("No tienes permisos para editar episodios.");
    return;
  }

  const id = Number(document.getElementById("edit-ep-id").value);
  const numero = Number(document.getElementById("edit-ep-numero").value);
  const titulo_ep = document.getElementById("edit-ep-titulo").value.trim() || null;
  const fuente_tipo = document.getElementById("edit-ep-fuente-tipo").value;
  const video_ref = document.getElementById("edit-ep-video-ref").value.trim() || null;

  if (!id || !numero) {
    setMsg("El número de episodio es obligatorio.");
    return;
  }

  try {
    await updateEpisode(id, { numero, titulo_ep, fuente_tipo, video_ref });
    closeEditForms();
    setMsg(`Episodio ${numero} actualizado.`);

    if (activeAnime) {
      cachedEpisodes = await fetchEpisodesByAnimeId(activeAnime.id);
      renderAnimeDetail(activeAnime, cachedEpisodes, "", currentRole);
    }
  } catch (err) {
    setMsg(`Error al actualizar episodio: ${err.message}`);
  }
}

async function handleDeleteEpisode(epId) {
  if (!hasStaffRole()) {
    setMsg("No tienes permisos para borrar episodios.");
    return;
  }

  const ep = cachedEpisodes.find((item) => item.id === epId);
  const label = ep ? `Ep. ${ep.numero}` : `#${epId}`;
  if (!window.confirm(`¿Seguro que quieres borrar ${label}?`)) {
    return;
  }

  try {
    if (ep) {
      await deleteEpisodeVideoIfNeeded(ep);
    }
    await deleteEpisode(epId);
    setMsg(`${label} borrado.`);

    if (activeAnime) {
      cachedEpisodes = await fetchEpisodesByAnimeId(activeAnime.id);
      renderAnimeDetail(activeAnime, cachedEpisodes, "", currentRole);
    }
  } catch (err) {
    setMsg(`Error al borrar episodio: ${err.message}`);
  }
}

async function handleCatalogClick(event) {
  const actionBtn = event.target.closest("[data-action]");
  if (actionBtn) {
    event.stopPropagation();
    const action = actionBtn.dataset.action;
    const id = Number(actionBtn.dataset.id);
    const anime = cachedAnimes.find((item) => item.id === id);

    if (action === "edit-anime" && anime) {
      openEditAnimeForm(anime);
    } else if (action === "delete-anime" && id) {
      await handleDeleteAnime(id);
    }
    return;
  }

  const card = event.target.closest("[data-anime-id]");
  if (!card) return;

  const animeId = Number(card.dataset.animeId);
  const anime = cachedAnimes.find((item) => item.id === animeId);
  if (!anime) return;

  activeAnime = anime;
  cachedEpisodes = [];
  renderAnimeDetail(anime, [], "Cargando episodios...", currentRole);

  try {
    const episodes = await fetchEpisodesByAnimeId(animeId);
    cachedEpisodes = episodes;
    renderAnimeDetail(anime, episodes, "", currentRole);
  } catch (err) {
    renderAnimeDetail(anime, [], `Error al cargar episodios: ${err.message}`, currentRole);
  }
}

async function handleEpisodeListClick(event) {
  const actionEl = event.target.closest("[data-action]");
  if (!actionEl) return;

  const action = actionEl.dataset.action;
  const epId = Number(actionEl.dataset.id);
  const ep = cachedEpisodes.find((e) => e.id === epId);
  if (!ep) return;

  if (action === "play-ep") {
    const url = resolveVideoUrl(ep);
    playEpisodeInPlayer(ep, url);
  } else if (action === "edit-ep") {
    openEditEpisodeForm(ep);
  } else if (action === "delete-ep") {
    await handleDeleteEpisode(ep.id);
  }
}

function bindEvents() {
  document.getElementById("btn-ir-login").addEventListener("click", () => openAuthPanel("login"));
  document.getElementById("btn-ir-registro").addEventListener("click", () => openAuthPanel("register"));
  document.getElementById("btn-cerrar-auth").addEventListener("click", closeAuthPanel);

  formLogin.addEventListener("submit", handleLogin);
  formRegister.addEventListener("submit", handleRegister);

  document.getElementById("btn-logout").addEventListener("click", handleLogout);
  document.getElementById("btn-reset").addEventListener("click", handleResetRequest);
  document.getElementById("btn-save-password").addEventListener("click", handleSaveNewPassword);
  document.getElementById("btn-search").addEventListener("click", handleSearch);
  document.getElementById("btn-volver").addEventListener("click", showCatalogView);
  document.getElementById("btn-cancelar-edit-anime").addEventListener("click", closeEditForms);
  document.getElementById("btn-cancelar-edit-ep").addEventListener("click", closeEditForms);

  busquedaInput.addEventListener("input", handleSearch);
  resultadosEl.addEventListener("click", handleCatalogClick);
  listaEpisodiosEl.addEventListener("click", handleEpisodeListClick);
  epFuenteTipoEl.addEventListener("change", syncEpisodeSourceInputs);
  formNuevoAnime.addEventListener("submit", handleCreateAnime);
  formNuevoEpisodio.addEventListener("submit", handleCreateEpisode);
  formEditarAnime.addEventListener("submit", handleUpdateAnime);
  formEditarEpisodio.addEventListener("submit", handleUpdateEpisode);

  onAuthChange(async (event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      toggleRecoveryForm(true);
      setMsg("Enlace válido: escribe tu nueva contraseña y guárdala.");
    }
    await syncSessionAndProfile(session);
  });
}

async function init() {
  syncEpisodeSourceInputs();
  bindEvents();
  try {
    const session = await getCurrentSession();
    await syncSessionAndProfile(session);
  } catch (err) {
    setMsg(`Error de sesión: ${err.message}`);
  }
  await handleSearch();
}

init();