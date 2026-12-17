import express from "express";
import helmet from "helmet";
import cors from "cors";
import authRouter from "./routes/auth.js";
import watchlistRouter from "./routes/watchlist.js";

const PORT = process.env.PORT || 3000;
const app = express();

app.use(helmet());

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  })
);

app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/watchlist", watchlistRouter);

// Centralized Express error handler
app.use((err, req, res, next) => {
  if (err.code === "23505") {
    return res.status(409).json({ error: "Username already in use." });
  }

  const status = err.status || err.statusCode || 500;
  return res
    .status(status)
    .json({ error: err.message || "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}...`);
});