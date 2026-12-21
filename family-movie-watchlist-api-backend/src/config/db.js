import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.nodeEnv === "production" ? { rejectUnauthorized: false } : false,
});

export async function createUser({ name, username, passwordHash, role }) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, username, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING user_id AS id, name, username, role`,
    [name, username, passwordHash, role]
  );
  return rows[0] ?? null;
}

export async function findByUsername(username) {
  const { rows } = await pool.query(
    `SELECT user_id AS id, name, username, role, password_hash AS "passwordHash"
     FROM users
     WHERE username = $1`,
    [username]
  );
  return rows[0] ?? null;
}

export async function findById(id) {
  const { rows } = await pool.query(
    `SELECT user_id AS id, name, username, role
     FROM users
     WHERE user_id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function getWatchlist(userId) {
  const user = await findById(userId);
  if (!user) return null;

  const { rows } = await pool.query(
    `SELECT movie_id AS id, title, genre, watched
     FROM movies
     WHERE user_id = $1
     ORDER BY movie_id ASC`,
    [userId]
  );
  return rows;
}

export async function addMovie(userId, { title, genre }) {
  const user = await findById(userId);
  if (!user) return null;

  const { rows } = await pool.query(
    `INSERT INTO movies (user_id, title, genre, watched)
     VALUES ($1, $2, $3, FALSE)
     RETURNING movie_id AS id, title, genre, watched`,
    [userId, title, genre]
  );
  return rows[0] ?? null;
}

export async function updateMovie(userId, movieId, { title, genre, watched }) {
  const { rows } = await pool.query(
    `UPDATE movies
     SET title = $1, genre = $2, watched = $3
     WHERE movie_id = $4 AND user_id = $5
     RETURNING movie_id AS id, title, genre, watched`,
    [title, genre, watched, movieId, userId]
  );
  return rows[0] ?? null;
}

export async function deleteMovie(userId, movieId) {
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
