const API_BASE = window.location.origin;

const searchInput = document.getElementById("searchInput");
const resetButton = document.getElementById("resetButton");
const genreSelectFilter = document.getElementById("genreSelect");
const ratingInput = document.getElementById("ratingInput");
const openCreateModalButton = document.getElementById("openCreateModalButton");
const moviesTable = document.getElementById("moviesTable");
const resultsInfo = document.getElementById("resultsInfo");
const messageArea = document.getElementById("messageArea");
const prevPageButton = document.getElementById("prevPageButton");
const nextPageButton = document.getElementById("nextPageButton");
const pageInfo = document.getElementById("pageInfo");
const movieModal = document.getElementById("movieModal");
const detailsModal = document.getElementById("detailsModal");
const detailsContent = document.getElementById("detailsContent");
const movieForm = document.getElementById("movieForm");
const movieIdInput = document.getElementById("movieId");
const movieModalTitle = document.getElementById("movieModalTitle");
const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const formMessageArea = document.getElementById("formMessageArea");
const confirmDeleteModal = document.getElementById("confirmDeleteModal");
const cancelDeleteButton = document.getElementById("cancelDeleteButton");
const confirmDeleteButton = document.getElementById("confirmDeleteButton");
const toastContainer = document.getElementById("toastContainer");
const genreSelectForm = document.getElementById("genreSelectForm");
const genreChips = document.getElementById("genreChips");
const actorInput = document.getElementById("actorInput");
const addActorButton = document.getElementById("addActorButton");
const actorChips = document.getElementById("actorChips");
const genreFormInput = document.getElementById("genreForm");
const starsFormInput = document.getElementById("starsForm");

const state = {
  currentPage: 1,
  itemsPerPage: 50,
  totalPages: 1,
  activeFilters: {
    title: "",
    genre: "",
    minRating: "",
  },
  searchTimeout: null,
  selectedMovie: null,
  movieToDelete: null,
  selectedGenres: [],
  selectedActors: [],
};

function showMessage(message, type = "success", messageAreaElement = messageArea) {
  messageAreaElement.textContent = message;
  messageAreaElement.className = `message-area message-${type}`;
}

function clearMessage(messageAreaElement = messageArea) {
  messageAreaElement.textContent = "";
  messageAreaElement.className = "message-area";
}

function showToast(message, type = "success", duration = 3000) {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("removing");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

function openModal(modalElement) {
  modalElement.classList.remove("hidden");
  modalElement.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function closeModal(modalElement) {
  modalElement.classList.add("hidden");
  modalElement.setAttribute("aria-hidden", "true");
  if (movieModal.classList.contains("hidden") && detailsModal.classList.contains("hidden")) {
    document.body.classList.remove("modal-open");
  }
}

function resetForm() {
  movieForm.reset();
  movieIdInput.value = "";
  movieModalTitle.textContent = "Agregar película";
  submitButton.textContent = "Guardar película";
  cancelEditButton.classList.add("hidden");
  clearMessage(formMessageArea);
  state.selectedGenres = [];
  state.selectedActors = [];
  genreSelectForm.value = "";
  actorInput.value = "";
  renderGenreChips();
  renderActorChips();
}

function getFormData() {
  return {
    title: document.getElementById("title").value.trim(),
    year: document.getElementById("year").value.trim(),
    certificate: document.getElementById("certificate").value.trim(),
    duration: document.getElementById("duration").value.trim(),
    genre: state.selectedGenres,
    rating: document.getElementById("rating").value.trim(),
    description: document.getElementById("description").value.trim(),
    stars: state.selectedActors,
    votes: document.getElementById("votes").value.trim(),
  };
}

function validateForm(data) {
  if (!data.title) return "El campo título no puede estar vacío.";
  if (!data.year) return "El campo año no puede estar vacío.";
  if (!data.duration) return "El campo duración no puede estar vacío.";
  if (!Array.isArray(data.genre) || data.genre.length === 0) return "Debe seleccionar al menos un género.";
  if (!data.rating) return "El campo rating no puede estar vacío.";
  if (!data.description) return "El campo descripción no puede estar vacío.";
  if (!Array.isArray(data.stars) || data.stars.length === 0) return "Debe agregar al menos un actor.";
  if (!data.votes) return "El campo votes no puede estar vacío.";
  
  if (Number.isNaN(Number(data.rating))) {
    return "El rating debe ser numérico.";
  }
  if (Number.isNaN(Number(data.year)) || Number.isNaN(Number(data.votes))) {
    return "Año y votes deben ser numéricos.";
  }
  return null;
}

function escapeText(value) {
  if (value === null || value === undefined || value === "") return "-";
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function renderGenreChips() {
  genreChips.innerHTML = "";
  state.selectedGenres.forEach((genre) => {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = `${escapeText(genre)}<button type="button" data-genre="${escapeText(genre)}">×</button>`;
    genreChips.appendChild(chip);
  });
  
  genreChips.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const genre = btn.dataset.genre;
      state.selectedGenres = state.selectedGenres.filter((g) => g !== genre);
      renderGenreChips();
    });
  });
}

function renderActorChips() {
  actorChips.innerHTML = "";
  state.selectedActors.forEach((actor) => {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = `${escapeText(actor)}<button type="button" data-actor="${escapeText(actor)}">×</button>`;
    actorChips.appendChild(chip);
  });
  
  actorChips.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const actor = btn.dataset.actor;
      state.selectedActors = state.selectedActors.filter((a) => a !== actor);
      renderActorChips();
    });
  });
}

function addGenre(genre) {
  genre = genre.trim();
  if (genre && !state.selectedGenres.includes(genre)) {
    state.selectedGenres.push(genre);
    renderGenreChips();
    genreSelectForm.value = "";
  }
}

function addActor(actor) {
  actor = actor.trim();
  if (actor && !state.selectedActors.includes(actor)) {
    state.selectedActors.push(actor);
    renderActorChips();
    actorInput.value = "";
  }
}

async function loadGenres() {
  try {
    const response = await fetch(`${API_BASE}/generos`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "No se pudieron cargar los géneros.");
    }

    // Cargar genres en el filter del toolbar
    while (genreSelectFilter.options.length > 1) {
      genreSelectFilter.remove(1);
    }
    data.data.forEach((genre) => {
      const option = document.createElement("option");
      option.value = genre;
      option.textContent = genre;
      genreSelectFilter.appendChild(option);
    });

    // Cargar genres en el select del formulario
    genreSelectForm.innerHTML = '<option value="">+ Agregar género</option>';
    data.data.forEach((genre) => {
      const option = document.createElement("option");
      option.value = genre;
      option.textContent = genre;
      genreSelectForm.appendChild(option);
    });
  } catch (error) {
    console.error("Error al cargar géneros:", error.message);
  }
}

function buildQueryUrl() {
  const params = new URLSearchParams();
  params.append("page", state.currentPage);
  params.append("limit", state.itemsPerPage);

  if (state.activeFilters.title) {
    params.append("title", state.activeFilters.title);
  }
  if (state.activeFilters.genre) {
    params.append("genre", state.activeFilters.genre);
  }
  if (state.activeFilters.minRating) {
    params.append("minRating", state.activeFilters.minRating);
  }

  return `${API_BASE}/peliculas?${params.toString()}`;
}

function updatePaginationInfo(total, page, totalPages) {
  const start = total === 0 ? 0 : (page - 1) * state.itemsPerPage + 1;
  const end = total === 0 ? 0 : Math.min(page * state.itemsPerPage, total);
  resultsInfo.textContent = total === 0 ? "Sin resultados" : `Mostrando ${start} - ${end} de ${total} películas`;
  pageInfo.textContent = `Página ${page} de ${totalPages}`;
  prevPageButton.disabled = page === 1;
  nextPageButton.disabled = page === totalPages;
}

function renderMovies(movies) {
  moviesTable.innerHTML = "";

  if (!movies.length) {
    moviesTable.innerHTML = `
      <tr>
        <td colspan="6">No se encontraron películas.</td>
      </tr>
    `;
    return;
  }

  movies.forEach((movie) => {
    const row = document.createElement("tr");
    const genreDisplay = Array.isArray(movie.genre) ? movie.genre.join(", ") : movie.genre;
    const starDisplay = Array.isArray(movie.stars) && movie.stars.length > 0 
      ? movie.stars.slice(0, 2).join(", ") + (movie.stars.length > 2 ? "..." : "")
      : "-";
    
    row.innerHTML = `
      <td>${escapeText(movie.title)}</td>
      <td>${escapeText(movie.year)}</td>
      <td>${escapeText(genreDisplay)}</td>
      <td>${escapeText(movie.rating)}</td>
      <td>${escapeText(movie.votes)}</td>
      <td>
        <div class="actions">
          <button class="action-view" data-action="view" type="button">Ver</button>
          <button class="action-edit" data-action="edit" type="button">Editar</button>
          <button class="action-delete" data-action="delete" type="button">Eliminar</button>
        </div>
      </td>
    `;

    row.querySelector('[data-action="view"]').addEventListener("click", () => openDetailsModal(movie));
    row.querySelector('[data-action="edit"]').addEventListener("click", () => openEditModal(movie));
    row.querySelector('[data-action="delete"]').addEventListener("click", () => openDeleteConfirmModal(movie.id));

    moviesTable.appendChild(row);
  });
}

async function loadMovies() {
  clearMessage();
  resultsInfo.textContent = "Cargando información...";

  try {
    const response = await fetch(buildQueryUrl());
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "No se pudieron cargar las películas.");
    }

    state.currentPage = data.page;
    state.totalPages = data.total_pages;

    renderMovies(data.data || []);
    updatePaginationInfo(data.total, data.page, state.totalPages);
  } catch (error) {
    resultsInfo.textContent = "Error de carga";
    renderMovies([]);
    showMessage(error.message, "error");
  }
}

function openCreateModal() {
  resetForm();
  openModal(movieModal);
}

function openEditModal(movie) {
  resetForm();
  movieModalTitle.textContent = "Editar película";
  submitButton.textContent = "Actualizar película";
  cancelEditButton.classList.remove("hidden");

  document.getElementById("title").value = movie.title || "";
  document.getElementById("year").value = movie.year || "";
  document.getElementById("certificate").value = movie.certificate || "";
  document.getElementById("duration").value = movie.duration || "";
  document.getElementById("rating").value = movie.rating || "";
  document.getElementById("description").value = movie.description || "";
  document.getElementById("votes").value = movie.votes || "";
  movieIdInput.value = movie.id;
  
  // Cargar géneros como chips
  state.selectedGenres = Array.isArray(movie.genre) ? [...movie.genre] : [];
  renderGenreChips();
  
  // Cargar actores como chips
  state.selectedActors = Array.isArray(movie.stars) ? [...movie.stars] : [];
  renderActorChips();

  openModal(movieModal);
}

function openDetailsModal(movie) {
  state.selectedMovie = movie;
  const genreDisplay = Array.isArray(movie.genre) ? movie.genre.join(", ") : movie.genre;
  const starsDisplay = Array.isArray(movie.stars) ? movie.stars.join(", ") : movie.stars;
  
  detailsContent.innerHTML = `
    <div class="detail-item"><span>ID</span><strong>${escapeText(movie.id)}</strong></div>
    <div class="detail-item"><span>Título</span><strong>${escapeText(movie.title)}</strong></div>
    <div class="detail-item"><span>Año</span><strong>${escapeText(movie.year)}</strong></div>
    <div class="detail-item"><span>Certificado</span><strong>${escapeText(movie.certificate)}</strong></div>
    <div class="detail-item"><span>Duración</span><strong>${escapeText(movie.duration)}</strong></div>
    <div class="detail-item"><span>Género</span><strong>${escapeText(genreDisplay)}</strong></div>
    <div class="detail-item"><span>Rating</span><strong>${escapeText(movie.rating)}</strong></div>
    <div class="detail-item"><span>Votes</span><strong>${escapeText(movie.votes)}</strong></div>
    <div class="detail-item detail-full"><span>Actores</span><strong>${escapeText(starsDisplay)}</strong></div>
    <div class="detail-item detail-full"><span>Descripción</span><p>${escapeText(movie.description)}</p></div>
  `;
  openModal(detailsModal);
}

async function submitMovie(event) {
  event.preventDefault();
  clearMessage(formMessageArea);

  const formData = getFormData();
  const validationError = validateForm(formData);
  if (validationError) {
    showMessage(validationError, "error", formMessageArea);
    return;
  }

  const payload = {
    title: formData.title,
    year: Number(formData.year),
    certificate: formData.certificate,
    duration: formData.duration,
    genre: formData.genre,
    rating: Number(formData.rating),
    description: formData.description,
    stars: formData.stars,
    votes: Number(formData.votes),
  };

  const movieId = movieIdInput.value;
  const method = movieId ? "PUT" : "POST";
  const endpoint = movieId ? `${API_BASE}/peliculas/${movieId}` : `${API_BASE}/peliculas`;
  const isUpdate = !!movieId;

  try {
    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.error || "No fue posible guardar la película.");
    }

    closeModal(movieModal);
    resetForm();
    state.currentPage = 1;
    await loadMovies();
    
    const successMessage = isUpdate 
      ? "Película actualizada correctamente" 
      : "Película agregada correctamente";
    showToast(successMessage, "success");
  } catch (error) {
    showMessage(error.message, "error", formMessageArea);
    showToast(error.message, "error");
  }
}

function openDeleteConfirmModal(movieId) {
  state.movieToDelete = movieId;
  openModal(confirmDeleteModal);
}

function closeDeleteConfirmModal() {
  state.movieToDelete = null;
  closeModal(confirmDeleteModal);
}

async function performDelete() {
  const movieId = state.movieToDelete;
  if (!movieId) return;

  closeDeleteConfirmModal();
  clearMessage();

  try {
    const response = await fetch(`${API_BASE}/peliculas/${movieId}`, { method: "DELETE" });
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "No fue posible eliminar la película.");
    }

    if (movieIdInput.value === movieId) {
      resetForm();
      closeModal(movieModal);
    }

    await loadMovies();
    showToast("Película eliminada correctamente", "success");
  } catch (error) {
    showMessage(error.message, "error");
    showToast(error.message, "error");
  }
}

function clearFilters() {
  searchInput.value = "";
  genreSelect.value = "";
  ratingInput.value = "";
  state.activeFilters = { title: "", genre: "", minRating: "" };
  state.currentPage = 1;
  loadMovies();
}

function applyFilters() {
  state.activeFilters.title = searchInput.value.trim();
  state.activeFilters.genre = genreSelect.value.trim();
  state.activeFilters.minRating = ratingInput.value.trim();
  state.currentPage = 1;
  loadMovies();
}

function debounceSearch() {
  clearTimeout(state.searchTimeout);
  state.searchTimeout = setTimeout(() => {
    applyFilters();
  }, 300);
}

openCreateModalButton.addEventListener("click", openCreateModal);
searchInput.addEventListener("input", debounceSearch);
genreSelectFilter.addEventListener("change", applyFilters);
ratingInput.addEventListener("change", applyFilters);
resetButton.addEventListener("click", clearFilters);

// Listeners para los chips en el formulario
genreSelectForm.addEventListener("change", (e) => {
  if (e.target.value) {
    addGenre(e.target.value);
  }
});

addActorButton.addEventListener("click", (e) => {
  e.preventDefault();
  if (actorInput.value) {
    addActor(actorInput.value);
  }
});

actorInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (actorInput.value) {
      addActor(actorInput.value);
    }
  }
});

prevPageButton.addEventListener("click", () => {
  if (state.currentPage > 1) {
    state.currentPage -= 1;
    loadMovies();
  }
});
nextPageButton.addEventListener("click", () => {
  if (state.currentPage < state.totalPages) {
    state.currentPage += 1;
    loadMovies();
  }
});
movieForm.addEventListener("submit", submitMovie);
cancelEditButton.addEventListener("click", () => {
  resetForm();
  closeModal(movieModal);
});
cancelDeleteButton.addEventListener("click", closeDeleteConfirmModal);
confirmDeleteButton.addEventListener("click", performDelete);
document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", () => {
    resetForm();
    closeModal(movieModal);
  });
});
document.querySelectorAll("[data-close-details-modal]").forEach((button) => {
  button.addEventListener("click", () => closeModal(detailsModal));
});
document.querySelectorAll("[data-close-confirm]").forEach((button) => {
  button.addEventListener("click", closeDeleteConfirmModal);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!movieModal.classList.contains("hidden")) {
      resetForm();
      closeModal(movieModal);
    }
    if (!detailsModal.classList.contains("hidden")) {
      closeModal(detailsModal);
    }
    if (!confirmDeleteModal.classList.contains("hidden")) {
      closeDeleteConfirmModal();
    }
  }
});

async function init() {
  await loadGenres();
  await loadMovies();
}

init();
