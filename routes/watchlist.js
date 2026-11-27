import express from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeModification } from "../middleware/authorize.js";
import {
  getWatchlist,
  addMovie,
  updateMovie,
  deleteMovie,
} from "../utils/db.js";

const router = express.Router();

router.use(authenticate);

router.get("/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    const watchlist = await getWatchlist(userId);

    if (!watchlist) {
      return res.status(404).json({ error: "User watchlist not found." });
    }

    return res.status(200).json(watchlist);
  } catch (err) {
    return res.status(500).json({ error: "Database error." });
  }
});

router.post("/:userId/movies", authorizeModification, async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { title, genre } = req.body || {};

    if (!title || !genre) {
      return res.status(400).json({ error: "Title and genre are required." });
    }

    const movie = await addMovie(userId, { title, genre });
    if (!movie) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.status(201).json(movie);
  } catch (err) {
    return res.status(500).json({ error: "Database error." });
  }
});

router.put("/:userId/movies/:movieId", authorizeModification, async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const movieId = Number(req.params.movieId);
    const updated = await updateMovie(userId, movieId, req.body || {});

    if (!updated) {
      return res.status(404).json({ error: "Movie or user not found." });
    }

    return res.status(200).json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Database error." });
  }
});

router.delete("/:userId/movies/:movieId", authorizeModification, async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const movieId = Number(req.params.movieId);
    const deleted = await deleteMovie(userId, movieId);

    if (!deleted) {
      return res.status(404).json({ error: "Movie or user not found." });
    }

    return res.status(200).json({ message: "Movie removed." });
  } catch (err) {
    return res.status(500).json({ error: "Database error." });
  }
});

export default router;