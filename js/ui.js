const els = {
  mensaje: document.getElementById("mensaje"),
  authSelector: document.getElementById("auth-selector"),
  authBox: document.getElementById("auth-box"),
  authTitulo: document.getElementById("auth-titulo"),
  formLogin: document.getElementById("form-login"),
  formRegister: document.getElementById("form-register"),
  sesionActiva: document.getElementById("sesion-activa"),
  usuarioInfo: document.getElementById("usuario-info"),
  formNuevaPassword: document.getElementById("form-nueva-password"),
  nuevaPassword: document.getElementById("nueva-password"),
  panelCarga: document.getElementById("panel-carga"),
  epAnimeSelect: document.getElementById("ep-anime-select"),
  epFuenteTipo: document.getElementById("ep-fuente-tipo"),
  epVideoFile: document.getElementById("ep-video-file"),
  epVideoRef: document.getElementById("ep-video-ref"),
  edicionBox: document.getElementById("edicion-box"),
  formEditarAnime: document.getElementById("form-editar-anime"),
  formEditarEpisodio: document.getElementById("form-editar-episodio"),
  resultados: document.getElementById("resultados"),
  detalleAnime: document.getElementById("detalle-anime"),
  detalleContenido: document.getElementById("detalle-contenido"),
  listaEpisodios: document.getElementById("lista-episodios"),
  playerContainer: document.getElementById("player-container"),
  playerTitulo: document.getElementById("player-titulo"),
  videoPlayer: document.getElementById("video-player"),
  playerEstado: document.getElementById("player-estado")
};

function isStaff(role) {
  return role === "admin" || role === "editor";
}

export function setMsg(texto) {
  els.mensaje.textContent = texto;
}

export function openAuthPanel(mode = "login") {
  els.authBox.style.display = "block";
  const isRegister = mode === "register";
  els.authTitulo.textContent = isRegister ? "Crear cuenta" : "Iniciar sesión";
  els.formLogin.style.display = isRegister ? "none" : "flex";
  els.formRegister.style.display = isRegister ? "flex" : "none";
}

export function closeAuthPanel() {
  els.authBox.style.display = "none";
  els.formLogin.reset();
  els.formRegister.reset();
}

export function renderAuthState(session, profile = null) {
  if (session?.user) {
    els.authSelector.style.display = "none";
    els.authBox.style.display = "none";
    els.sesionActiva.style.display = "flex";

    const role = profile?.rol || "user";
    const nombre =
      profile?.username ||
      session.user.user_metadata?.nombre ||
      session.user.user_metadata?.username ||
      "";
    const correo = profile?.email || session.user.email || "";
    const etiquetaUsuario = nombre ? `${nombre} (${correo})` : correo;

    els.usuarioInfo.textContent = `${etiquetaUsuario} · ${role}`;

    const canManage = isStaff(role);
    els.panelCarga.style.display = canManage ? "block" : "none";
    if (!canManage) {
      closeEditForms();
    }
  } else {
    els.authSelector.style.display = "flex";
    els.sesionActiva.style.display = "none";
    els.panelCarga.style.display = "none";
    closeEditForms();
  }
}

export function populateAnimeSelect(animes = []) {
  if (!els.epAnimeSelect) return;
  const previousValue = els.epAnimeSelect.value;
  const options = ['<option value="">Selecciona un anime...</option>'].concat(
    animes.map((anime) => `<option value="${anime.id}">${anime.titulo}</option>`)
  );
  els.epAnimeSelect.innerHTML = options.join("");
  if (previousValue) {
    els.epAnimeSelect.value = previousValue;
  }
}

export function syncEpisodeSourceInputs() {
  const isUpload = els.epFuenteTipo.value === "supabase";
  els.epVideoFile.style.display = isUpload ? "block" : "none";
  els.epVideoRef.style.display = isUpload ? "none" : "block";
}

export function toggleRecoveryForm(visible) {
  if (visible) {
    els.authBox.style.display = "block";
    els.formLogin.style.display = "none";
    els.formRegister.style.display = "none";
    els.authTitulo.textContent = "Restablecer contraseña";
  }
  els.formNuevaPassword.style.display = visible ? "block" : "none";
  if (!visible) {
    els.nuevaPassword.value = "";
  }
}

export function openEditAnimeForm(anime) {
  els.panelCarga.style.display = "block";
  els.edicionBox.style.display = "grid";
  els.formEditarAnime.style.display = "flex";
  els.formEditarEpisodio.style.display = "none";

  document.getElementById("edit-anime-id").value = anime.id;
  document.getElementById("edit-anime-titulo").value = anime.titulo || "";
  document.getElementById("edit-anime-portada").value = anime.portada_url || "";
  document.getElementById("edit-anime-estado").value = anime.estado || "En emisión";
  document.getElementById("edit-anime-generos").value = Array.isArray(anime.generos)
    ? anime.generos.join(", ")
    : anime.generos || "";
  document.getElementById("edit-anime-sinopsis").value = anime.sinopsis || "";
  els.formEditarAnime.scrollIntoView({ behavior: "smooth" });
}

export function openEditEpisodeForm(ep) {
  els.panelCarga.style.display = "block";
  els.edicionBox.style.display = "grid";
  els.formEditarEpisodio.style.display = "flex";
  els.formEditarAnime.style.display = "none";

  document.getElementById("edit-ep-id").value = ep.id;
  document.getElementById("edit-ep-numero").value = ep.numero || 1;
  document.getElementById("edit-ep-titulo").value = ep.titulo_ep || "";
  document.getElementById("edit-ep-fuente-tipo").value = ep.fuente_tipo || "supabase";
  document.getElementById("edit-ep-video-ref").value = ep.video_ref || "";
  els.formEditarEpisodio.scrollIntoView({ behavior: "smooth" });
}

export function closeEditForms() {
  els.formEditarAnime.reset();
  els.formEditarEpisodio.reset();
  els.formEditarAnime.style.display = "none";
  els.formEditarEpisodio.style.display = "none";
  els.edicionBox.style.display = "none";
}

export function renderAnimes(animes, errorMsg = "", role = null) {
  resetVideoPlayer();
  els.detalleAnime.style.display = "none";
  els.resultados.style.display = "grid";

  if (errorMsg) {
    els.resultados.innerHTML = `<p>${errorMsg}</p>`;
    return;
  }

  if (!animes || animes.length === 0) {
    els.resultados.innerHTML = "<p>No se encontraron animes.</p>";
    return;
  }

  const canManage = isStaff(role);

  els.resultados.innerHTML = animes
    .map(
      (anime) => `
        <article class="card" data-anime-id="${anime.id}">
          <img src="${anime.portada_url || ""}" alt="${anime.titulo}" />
          <h4>${anime.titulo}</h4>
          <div class="estado">${anime.estado || ""}</div>
          <p class="card-synopsis">${anime.sinopsis || "Sin sinopsis."}</p>
          ${
            canManage
              ? `
                <div class="card-actions">
                  <button type="button" class="secundario" data-action="edit-anime" data-id="${anime.id}">Editar</button>
                  <button type="button" class="peligro" data-action="delete-anime" data-id="${anime.id}">Borrar</button>
                </div>
              `
              : ""
          }
        </article>
      `
    )
    .join("");
}

export function renderAnimeDetail(anime, episodes = [], errorMsg = "", role = null) {
  resetVideoPlayer();
  els.resultados.style.display = "none";
  els.detalleAnime.style.display = "block";

  els.detalleContenido.innerHTML = `
    <img src="${anime.portada_url || ""}" alt="${anime.titulo}" />
    <div class="detalle-info">
      <h2>${anime.titulo}</h2>
      <div class="estado">${anime.estado || ""}</div>
      <p class="card-synopsis">${anime.sinopsis || "Sin sinopsis."}</p>
    </div>
  `;

  if (errorMsg) {
    els.listaEpisodios.innerHTML = `<p>${errorMsg}</p>`;
    return;
  }

  if (!episodes || episodes.length === 0) {
    els.listaEpisodios.innerHTML = "<p>Todavía no hay episodios cargados para este anime.</p>";
    return;
  }

  const canManage = isStaff(role);

  els.listaEpisodios.innerHTML = episodes
    .map(
      (ep) => `
        <div class="episodio-item" data-ep-id="${ep.id}">
          <div data-action="play-ep" data-id="${ep.id}">
            <strong>Ep. ${ep.numero}</strong> — ${ep.titulo_ep || "Sin título"}
          </div>
          <div class="ep-actions">
            <span class="episodio-meta" data-action="play-ep" data-id="${ep.id}">${ep.fuente_tipo || "sin fuente"} · Reproducir</span>
            ${
              canManage
                ? `
                  <button type="button" class="secundario" data-action="edit-ep" data-id="${ep.id}">Editar</button>
                  <button type="button" class="peligro" data-action="delete-ep" data-id="${ep.id}">Borrar</button>
                `
                : ""
            }
          </div>
        </div>
      `
    )
    .join("");
}

export function playEpisodeInPlayer(ep, url) {
  els.playerContainer.style.display = "block";
  els.playerTitulo.textContent = `Ep. ${ep.numero} — ${ep.titulo_ep || "Sin título"}`;

  document.querySelectorAll(".episodio-item").forEach((el) => {
    el.classList.toggle("activo", Number(el.dataset.epId) === ep.id);
  });

  if (!url) {
    els.videoPlayer.removeAttribute("src");
    els.videoPlayer.load();
    els.playerEstado.textContent = "Este episodio no tiene una URL de video válida o su fuente aún no está conectada.";
    return;
  }

  els.playerEstado.textContent = `Fuente: ${ep.fuente_tipo}`;
  els.videoPlayer.src = url;
  els.videoPlayer.play().catch(() => {});
}

export function resetVideoPlayer() {
  els.videoPlayer.pause();
  els.videoPlayer.removeAttribute("src");
  els.videoPlayer.load();
  els.playerContainer.style.display = "none";
  els.playerEstado.textContent = "";
}

export function showCatalogView() {
  resetVideoPlayer();
  els.detalleAnime.style.display = "none";
  els.resultados.style.display = "grid";
}