import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

export async function createUser({name, username, passwordHash, role}) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, username, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING user_id AS id, name, username, role`,
     [name, username, passwordHash, role]
  )
  return rows[0] || null;
}

export async function findByUsername(username) {
  const { rows } = await pool.query(
    `SELECT user_id AS id, name, username, role, password_hash AS "passwordHash"
     FROM users
     WHERE username = $1`,
    [username]
  );
  return rows[0] || null;
}

export async function findById(id) {
  const { rows } = await pool.query(
    `SELECT user_id AS id, name, username, role
     FROM users
     WHERE user_id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function getWatchlist(userId) {
  const user = await findById(userId);
  if (!user) {
    return null;
  }
  const { rows } = await pool.query(
    `SELECT movie_id AS id, title, genre, watched
     FROM movies
     WHERE user_id = $1
     ORDER BY movie_id ASC`,
    [userId]
  );
  return rows;
}

export async function addMovie(userId, movieData) {
  const user = await findById(userId);
  if (!user) {
    return null;
  }

  const { rows } = await pool.query(
    `INSERT INTO movies (user_id, title, genre, watched)
     VALUES ($1, $2, $3, FALSE)
     RETURNING movie_id AS id, title, genre, watched`,
    [userId, movieData.title, movieData.genre]
  );

  return rows[0];
}

export async function updateMovie(userId, movieId, updates) {
  const user = await findById(userId);
  if (!user) {
    return null;
  }

  const { rows: existingRows } = await pool.query(
    `SELECT movie_id AS id, title, genre, watched
     FROM movies
     WHERE movie_id = $1 AND user_id = $2`,
    [movieId, userId]
  );

  if (existingRows.length === 0) {
    return null;
  }

  const current = existingRows[0];
  const nextTitle = updates.title ?? current.title;
  const nextGenre = updates.genre ?? current.genre;
  const nextWatched =
    typeof updates.watched === "boolean" ? updates.watched : current.watched;

  const { rows } = await pool.query(
    `UPDATE movies
     SET title = $1, genre = $2, watched = $3
     WHERE movie_id = $4 AND user_id = $5
     RETURNING movie_id AS id, title, genre, watched`,
    [nextTitle, nextGenre, nextWatched, movieId, userId]
  );

  return rows[0];
}

export async function deleteMovie(userId, movieId) {
  const user = await findById(userId);
  if (!user) {
    return null;
  }

  const { rowCount } = await pool.query(
    `DELETE FROM movies
     WHERE movie_id = $1 AND user_id = $2`,
    [movieId, userId]
  );

  return rowCount > 0;
}


export async function closeDatabase() {
  await pool.end();
}