export default function MovieForm({
  title,
  setTitle,
  genre,
  setGenre,
  onSubmit,
}) {
  return (
    <section className="panel">
      <h2>Add Movie</h2>

      <form onSubmit={onSubmit} className="inline-form">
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
  );
}