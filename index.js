import express from "express";
import helmet from "helmet";
import path from 'path';
import { fileURLToPath } from 'url';
import authRouter from "./routes/auth.js";
import watchlistRouter from "./routes/watchlist.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT;
const app = express();

app.use(helmet());
app.use(express.json());

app.get('/', (req, res) => {
    res.redirect(302, '/form');
});

app.get('/form', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(express.static(path.join(__dirname, 'public')));

app.use("/api/auth", authRouter);
app.use("/api/watchlist", watchlistRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}...`);
});