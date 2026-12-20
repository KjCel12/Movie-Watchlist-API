import MovieItem from "./MovieItem.jsx";

export default function MovieList({
  movies,
  loading,
  ...movieItemProps
}) {
  return (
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
              <MovieItem movie={movie} {...movieItemProps} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}