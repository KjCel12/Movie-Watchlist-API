export default function MovieItem({
  movie,
  editingId,
  editTitle,
  setEditTitle,
  editGenre,
  setEditGenre,
  editWatched,
  setEditWatched,
  onBeginEdit,
  onCancelEdit,
  onUpdate,
  onToggleWatched,
  onDelete,
}) {
  if (editingId === movie.id) {
    return (
      <form
        onSubmit={(e) => onUpdate(e, movie.id)}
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

        <button type="button" onClick={onCancelEdit}>
          Cancel
        </button>
      </form>
    );
  }

  return (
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
        <button type="button" onClick={() => onToggleWatched(movie)}>
          {movie.watched ? "Mark Unwatched" : "Mark Watched"}
        </button>

        <button type="button" onClick={() => onBeginEdit(movie)}>
          Edit
        </button>

        <button
          type="button"
          className="btn-danger"
          onClick={() => onDelete(movie.id)}
        >
          Delete
        </button>
      </div>
    </>
  );
}