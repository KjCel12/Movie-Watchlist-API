
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  addWatchlistMovie,
  decodeJwtPayload,
  deleteWatchlistMovie,
  getToken,
  getUserWatchlist,
  setToken,
  updateWatchlistMovie,
} from "../api.js";

import Alert from "../components/Alert.jsx";
import Header from "../components/Header.jsx";
import UserSelector from "../components/UserSelector.jsx";
import MovieForm from "../components/MovieForm.jsx";
import MovieList from "../components/MovieList.jsx";

export default function WatchlistPage() {
  const navigate = useNavigate();

  // Authenticated user
  const token = getToken();
  const user = token ? decodeJwtPayload(token) : null;

  // Watchlist state
  const [selectedUserId, setSelectedUserId] = useState(
    user?.id ? String(user.id) : ""
  );
  const [movies, setMovies] = useState([]);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");

  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editGenre, setEditGenre] = useState("");
  const [editWatched, setEditWatched] = useState(false);

  // Status and loading state
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Fetch user's watchlist
  const fetchMovies = useCallback(async (userId) => {
    if (!userId || Number(userId) <= 0) {
      setMovies([]);
      return;
    }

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
  }, []);

  // Fetch watchlist when selected user ID changes
  useEffect(() => {
    fetchMovies(selectedUserId);
  }, [fetchMovies, selectedUserId]);

  // Logout
  function handleLogout() {
    setToken(null);
    setMovies([]);
    setSelectedUserId("");
    navigate("/login", { replace: true });
  }

  // Change selected user
  function handleUserIdChange(e) {
    setSelectedUserId(e.target.value);
  }

  // Add movie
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

  // Begin editing movie
  function beginEdit(movie) {
    setEditingId(movie.id);
    setEditTitle(movie.title);
    setEditGenre(movie.genre);
    setEditWatched(Boolean(movie.watched));
  }

  // Cancel editing
  function cancelEdit() {
    setEditingId(null);
    setEditTitle("");
    setEditGenre("");
    setEditWatched(false);
  }

  // Update movie
  async function handleUpdateMovie(e, movieId) {
    e.preventDefault();

    setError("");
    setNotice("");

    try {
      const updated = await updateWatchlistMovie(
        selectedUserId,
        movieId,
        {
          title: editTitle,
          genre: editGenre,
          watched: editWatched,
        }
      );

      setMovies((prev) =>
        prev.map((item) => (item.id === movieId ? updated : item))
      );

      cancelEdit();
      setNotice("Movie updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  // Toggle watched status
  async function handleToggleWatched(movie) {
    setError("");
    setNotice("");

    try {
      const updated = await updateWatchlistMovie(
        selectedUserId,
        movie.id,
        {
          title: movie.title,
          genre: movie.genre,
          watched: !movie.watched,
        }
      );

      setMovies((prev) =>
        prev.map((item) => (item.id === movie.id ? updated : item))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // Delete movie
  async function handleDeleteMovie(movieId) {
    setError("");
    setNotice("");

    try {
      await deleteWatchlistMovie(selectedUserId, movieId);

      setMovies((prev) =>
        prev.filter((item) => item.id !== movieId)
      );

      setNotice("Movie removed.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="page">
      <Header user={user} onLogout={handleLogout} />

      <UserSelector
        user={user}
        selectedUserId={selectedUserId}
        onUserIdChange={handleUserIdChange}
        onRefresh={() => fetchMovies(selectedUserId)}
        loading={loading}
      />

      <Alert notice={notice} error={error} />

      <MovieForm
        title={title}
        setTitle={setTitle}
        genre={genre}
        setGenre={setGenre}
        onSubmit={handleCreateMovie}
      />

      <MovieList
        movies={movies}
        loading={loading}
        editingId={editingId}
        editTitle={editTitle}
        setEditTitle={setEditTitle}
        editGenre={editGenre}
        setEditGenre={setEditGenre}
        editWatched={editWatched}
        setEditWatched={setEditWatched}
        onBeginEdit={beginEdit}
        onCancelEdit={cancelEdit}
        onUpdate={handleUpdateMovie}
        onToggleWatched={handleToggleWatched}
        onDelete={handleDeleteMovie}
      />
    </main>
  );
}
