import express from "express";
import helmet from "helmet";
import cors from "cors";

import authRouter from "./routes/auth.js";
import watchlistRouter from "./routes/watchlist.js";

const app = express();

const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://family-movie-watchlist-two.vercel.app",
]);

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/watchlist", watchlistRouter);

app.use((err, req, res, next) => {
  if (err.code === "23505") {
    return res.status(409).json({ error: "Username already in use." });
  }

  const status = err.status || err.statusCode || 500;
  return res.status(status).json({
    error: status === 500 ? "Internal server error." : err.message,
  });
});

export default app;
