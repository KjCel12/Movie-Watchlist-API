import { useState } from "react";
import {
  addWatchlistMovie,
  decodeJwtPayload,
  deleteWatchlistMovie,
  getToken,
  getUserWatchlist,
  loginAccount,
  registerAccount,
  setToken,
  updateWatchlistMovie,
} from "./api.js";

export default function App() {
  const [mode, setMode] = useState("login");
  const [user, setUser] = useState(() => {
    const token = getToken();
    return token ? decodeJwtPayload(token) : null;
  });

  // Auth form fields
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("child");

  // Watchlist state
  const [selectedUserId, setSelectedUserId] = useState(() => {
    const token = getToken();
    const decoded = token ? decodeJwtPayload(token) : null;
    return decoded?.id ? String(decoded.id) : "";
  });
  const [movies, setMovies] = useState([]);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");

  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editGenre, setEditGenre] = useState("");
  const [editWatched, setEditWatched] = useState(false);

  // Status & loading state
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function fetchMovies(userId) {
    if (!userId) return;
    setLoading(true);
    setError("");
    try {
      const list = await getUserWatchlist(userId);
      setMovies(Array.isArray(list) ? list : []);
    } catch (err) {
      setMovies([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAuth(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      if (mode === "register") {
        await registerAccount({
          name: name.trim(),
          username: username.trim(),
          password,
          role,
        });
        setNotice("Registration successful. Please log in.");
        setMode("login");
        setName("");
        setPassword("");
      } else {
        const res = await loginAccount({
          username: username.trim(),
          password,
        });
        setToken(res.token);
        const decoded = decodeJwtPayload(res.token);
        const nextUserId = decoded?.id ? String(decoded.id) : "";
        setUser(decoded);
        setSelectedUserId(nextUserId);
        setNotice("Logged in.");
        setPassword("");
        if (nextUserId) {
          await fetchMovies(nextUserId);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setMovies([]);
    setSelectedUserId("");
    setNotice("");
    setError("");
  }

  async function handleUserIdChange(e) {
    const nextId = e.target.value;
    setSelectedUserId(nextId);
    if (nextId && Number(nextId) > 0) {
      await fetchMovies(nextId);
    }
  }

  async function handleCreateMovie(e) {
    e.preventDefault();
    if (!selectedUserId) return;
    setError("");
    setNotice("");

    try {
      const created = await addWatchlistMovie(selectedUserId, {
        title,
        genre,
      });
      setMovies((prev) => [...prev, created]);
      setTitle("");
      setGenre("");
      setNotice("Movie added.");
    } catch (err) {
      setError(err.message);
    }
  }

  function beginEdit(movie) {
    setEditingId(movie.id);
    setEditTitle(movie.title);
    setEditGenre(movie.genre);
    setEditWatched(Boolean(movie.watched));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle("");
    setEditGenre("");
    setEditWatched(false);
  }

  async function handleUpdateMovie(e, movieId) {
    e.preventDefault();
    setError("");
    setNotice("");

    try {
      const updated = await updateWatchlistMovie(selectedUserId, movieId, {
        title: editTitle,
        genre: editGenre,
        watched: editWatched,
      });
      setMovies((prev) =>
        prev.map((item) => (item.id === movieId ? updated : item))
      );
      cancelEdit();
      setNotice("Movie updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleWatched(movie) {
    setError("");
    setNotice("");

    try {
      const updated = await updateWatchlistMovie(selectedUserId, movie.id, {
        title: movie.title,
        genre: movie.genre,
        watched: !movie.watched,
      });
      setMovies((prev) =>
        prev.map((item) => (item.id === movie.id ? updated : item))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteMovie(movieId) {
    setError("");
    setNotice("");

    try {
      await deleteWatchlistMovie(selectedUserId, movieId);
      setMovies((prev) => prev.filter((item) => item.id !== movieId));
      setNotice("Movie removed.");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <main className="page">
        <section className="panel auth-panel">
          <h1>Family Movie Watchlist</h1>
          <p className="muted">
            {mode === "login"
              ? "Sign in to manage your watchlist."
              : "Register a new family member account."}
          </p>

          <div className="mode-switch">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
                setNotice("");
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => {
                setMode("register");
                setError("");
                setNotice("");
              }}
            >
              Register
            </button>
          </div>

          {notice && <p className="alert success">{notice}</p>}
          {error && <p className="alert error">{error}</p>}

          <form onSubmit={handleAuth} className="form-stack">
            {mode === "register" && (
              <label>
                Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  required
                />
              </label>
            )}

            <label>
              Username
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
              />
            </label>

            {mode === "register" && (
              <label>
                Role
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="child">child</option>
                  <option value="parent">parent</option>
                </select>
              </label>
            )}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading
                ? "Submitting..."
                : mode === "login"
                  ? "Login"
                  : "Register"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="panel header-row">
        <div>
          <h1>Family Movie Watchlist</h1>
          <p className="muted">
            Logged in as <strong>{user.username}</strong> (ID: {user.id}, Role:{" "}
            <strong>{user.role}</strong>)
          </p>
        </div>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <section className="panel controls-row">
        <label className="inline-label">
          User ID:
          <input
            type="number"
            min="1"
            value={selectedUserId}
            onChange={handleUserIdChange}
            disabled={user.role !== "parent"}
          />
        </label>
        <button
          type="button"
          onClick={() => fetchMovies(selectedUserId)}
          disabled={loading}
        >
          Refresh
        </button>
      </section>

      {notice && <p className="alert success">{notice}</p>}
      {error && <p className="alert error">{error}</p>}

      <section className="panel">
        <h2>Add Movie</h2>
        <form onSubmit={handleCreateMovie} className="inline-form">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Movie title"
            required
          />
          <input
            type="text"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Genre"
            required
          />
          <button type="submit" className="btn-primary">
            Add
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Movies ({movies.length})</h2>
        {loading ? (
          <p className="muted">Loading watchlist...</p>
        ) : movies.length === 0 ? (
          <p className="muted">No movies found.</p>
        ) : (
          <ul className="movie-list">
            {movies.map((movie) => (
              <li key={movie.id} className="movie-row">
                {editingId === movie.id ? (
                  <form
                    onSubmit={(e) => handleUpdateMovie(e, movie.id)}
                    className="inline-form"
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      value={editGenre}
                      onChange={(e) => setEditGenre(e.target.value)}
                      required
                    />
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={editWatched}
                        onChange={(e) => setEditWatched(e.target.checked)}
                      />
                      Watched
                    </label>
                    <button type="submit" className="btn-primary">
                      Save
                    </button>
                    <button type="button" onClick={cancelEdit}>
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="movie-meta">
                      <strong>{movie.title}</strong>
                      <span className="tag">{movie.genre}</span>
                      <span
                        className={`tag ${
                          movie.watched ? "tag-watched" : "tag-unwatched"
                        }`}
                      >
                        {movie.watched ? "Watched" : "Unwatched"}
                      </span>
                    </div>
                    <div className="btn-group">
                      <button
                        type="button"
                        onClick={() => handleToggleWatched(movie)}
                      >
                        {movie.watched ? "Mark Unwatched" : "Mark Watched"}
                      </button>
                      <button type="button" onClick={() => beginEdit(movie)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDeleteMovie(movie.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}