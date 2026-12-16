const API_BASE = "/api";

let authToken = localStorage.getItem("watchlist_token") || null;
let currentUser = null;

// DOM Elements
const loginSection = document.getElementById("login-section");
const appSection = document.getElementById("app-section");
const userSession = document.getElementById("user-session");
const userBadge = document.getElementById("user-badge");
const statusMessage = document.getElementById("status-message");

const loginForm = document.getElementById("login-form");
const logoutBtn = document.getElementById("logout-btn");
const userSelect = document.getElementById("user-select");
const addMovieForm = document.getElementById("add-movie-form");
const movieList = document.getElementById("movie-list");

// Decode JWT payload safely on the client to read id, username, and role
function parseJwt(token) {
  try {
    const base64Payload = token.split(".")[1];
    return JSON.parse(atob(base64Payload));
  } catch {
    return null;
  }
}

function showStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.classList.remove("hidden", "error");
  if (isError) {
    statusMessage.classList.add("error");
  }
}

function clearStatus() {
  statusMessage.classList.add("hidden");
}

function updateUIState() {
  if (authToken) {
    currentUser = parseJwt(authToken);
  }

  if (currentUser && currentUser.exp * 1000 > Date.now()) {
    loginSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    userSession.classList.remove("hidden");
    userBadge.textContent = `${currentUser.username} (${currentUser.role})`;
    userSelect.value = String(currentUser.id);
    fetchWatchlist(userSelect.value);
  } else {
    authToken = null;
    currentUser = null;
    localStorage.removeItem("watchlist_token");
    loginSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    userSession.classList.add("hidden");
  }
}

// 1. POST /api/auth/login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearStatus();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      showStatus(data.error || "Login failed.", true);
      return;
    }

    authToken = data.token;
    localStorage.setItem("watchlist_token", authToken);
    loginForm.reset();
    showStatus("Logged in successfully.");
    updateUIState();
  } catch (err) {
    showStatus("Network error while logging in.", true);
  }
});

// Logout
logoutBtn.addEventListener("click", () => {
  authToken = null;
  currentUser = null;
  localStorage.removeItem("watchlist_token");
  clearStatus();
  updateUIState();
});

// Switch selected family member's watchlist
userSelect.addEventListener("change", () => {
  clearStatus();
  fetchWatchlist(userSelect.value);
});

// 2. GET /api/watchlist/:userId
async function fetchWatchlist(userId) {
  movieList.innerHTML = "<li class='movie-meta'>Loading...</li>";

  try {
    const res = await fetch(`${API_BASE}/watchlist/${userId}`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      movieList.innerHTML = "";
      showStatus(data.error || "Could not load watchlist.", true);
      return;
    }

    renderMovies(userId, data);
  } catch (err) {
    movieList.innerHTML = "";
    showStatus("Network error loading watchlist.", true);
  }
}

// 3. POST /api/watchlist/:userId/movies
addMovieForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearStatus();

  const userId = userSelect.value;
  const title = document.getElementById("movie-title").value.trim();
  const genre = document.getElementById("movie-genre").value.trim();

  try {
    const res = await fetch(`${API_BASE}/watchlist/${userId}/movies`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ title, genre }),
    });

    const data = await res.json();

    if (!res.ok) {
      showStatus(data.error || "Failed to add movie.", true);
      return;
    }

    addMovieForm.reset();
    showStatus(`Added "${data.title}".`);
    fetchWatchlist(userId);
  } catch (err) {
    showStatus("Network error adding movie.", true);
  }
});

// 4. PUT /api/watchlist/:userId/movies/:movieId
async function toggleWatched(userId, movie) {
  clearStatus();

  try {
    const res = await fetch(`${API_BASE}/watchlist/${userId}/movies/${movie.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ watched: !movie.watched }),
    });

    const data = await res.json();

    if (!res.ok) {
      showStatus(data.error || "Failed to update movie.", true);
      return;
    }

    showStatus(`Marked "${data.title}" as ${data.watched ? "watched" : "unwatched"}.`);
    fetchWatchlist(userId);
  } catch (err) {
    showStatus("Network error updating movie.", true);
  }
}

// 5. DELETE /api/watchlist/:userId/movies/:movieId
async function removeMovie(userId, movieId) {
  clearStatus();

  try {
    const res = await fetch(`${API_BASE}/watchlist/${userId}/movies/${movieId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      showStatus(data.error || "Failed to delete movie.", true);
      return;
    }

    showStatus(data.message || "Movie removed.");
    fetchWatchlist(userId);
  } catch (err) {
    showStatus("Network error deleting movie.", true);
  }
}

function renderMovies(userId, movies) {
  movieList.innerHTML = "";

  if (movies.length === 0) {
    movieList.innerHTML = "<li class='movie-meta'>No movies in this watchlist yet.</li>";
    return;
  }

  movies.forEach((movie) => {
    const li = document.createElement("li");
    li.className = "movie-item";

    const infoDiv = document.createElement("div");
    infoDiv.className = "movie-info";

    const titleSpan = document.createElement("span");
    titleSpan.className = `movie-title ${movie.watched ? "watched" : ""}`;
    titleSpan.textContent = movie.title;

    const genreBadge = document.createElement("span");
    genreBadge.className = "badge";
    genreBadge.textContent = movie.genre;
    titleSpan.appendChild(genreBadge);

    const metaSpan = document.createElement("span");
    metaSpan.className = "movie-meta";
    metaSpan.textContent = `ID: ${movie.id} • Status: ${movie.watched ? "Watched" : "Unwatched"}`;

    infoDiv.appendChild(titleSpan);
    infoDiv.appendChild(metaSpan);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "movie-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "secondary";
    toggleBtn.textContent = movie.watched ? "Undo" : "Watched";
    toggleBtn.addEventListener("click", () => toggleWatched(userId, movie));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => removeMovie(userId, movie.id));

    actionsDiv.appendChild(toggleBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(infoDiv);
    li.appendChild(actionsDiv);
    movieList.appendChild(li);
  });
}

// Initialize on page load
updateUIState();