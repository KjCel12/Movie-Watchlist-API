import express from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRead, authorizeModification } from "../middleware/authorize.js";
import {
  getWatchlist,
  addMovie,
  updateMovie,
  deleteMovie,
} from "../utils/db.js";

const router = express.Router();

router.use(authenticate);

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

router.get("/:userId", authorizeRead, async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.userId);
    if (!userId) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    
    const watchlist = await getWatchlist(userId);
    if (!watchlist) {
      return res.status(404).json({ error: "User watchlist not found." });
    }

    return res.status(200).json(watchlist);
  } catch (err) {
    return next(err);
  }
});

router.post("/:userId/movies", authorizeModification, async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.userId);
    if (!userId) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    const { title, genre } = req.body || {};
    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanGenre = typeof genre === "string" ? genre.trim() : "";

    if (!cleanTitle || !cleanGenre) {
      return res.status(400).json({ error: "Title and genre are required non-empty strings." });
    }

    const movie = await addMovie(userId, {
      title: cleanTitle,
      genre: cleanGenre,
    });
    if (!movie) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.status(201).json(movie);
  } catch (err) {
    return next(err);
  }
});

router.put("/:userId/movies/:movieId", authorizeModification, async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.userId);
    const movieId = parsePositiveInt(req.params.movieId);

    if (!userId) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    if (!movieId) {
      return res.status(400).json({ error: "Invalid movie ID." });
    }

    const { title, genre, watched } = req.body || {};

    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanGenre = typeof genre === "string" ? genre.trim() : "";

    if (!cleanTitle || !cleanGenre || typeof watched !== "boolean") {
      return res.status(400).json({ error: "Title and genre are required non-empty strings, and watched must be a boolean.", });
    }

    const updated = await updateMovie(userId, movieId, {
      title: cleanTitle,
      genre: cleanGenre,
      watched
    });

    if (!updated) {
      return res.status(404).json({ error: "Movie or user not found." });
    }

    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
});

router.delete("/:userId/movies/:movieId", authorizeModification, async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.userId);
    const movieId = parsePositiveInt(req.params.movieId);

    if (!userId) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    if (!movieId) {
      return res.status(400).json({ error: "Invalid movie ID." });
    }

    const deleted = await deleteMovie(userId, movieId);
    if (!deleted) {
      return res.status(404).json({ error: "Movie or user not found." });
    }

    return res.status(200).json({ message: "Movie removed." });
  } catch (err) {
    return next(err);
  }
});

export default router;