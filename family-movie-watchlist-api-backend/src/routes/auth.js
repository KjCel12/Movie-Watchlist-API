import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { createUser, findByUsername } from "../config/db.js";
import { cleanNonEmptyString } from "../utils/params.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  const { name, username, password, role } = req.body ?? {};
  const cleanName = cleanNonEmptyString(name);
  const cleanUsername = cleanNonEmptyString(username);

  if (!cleanName || !cleanUsername || typeof password !== "string" || password.length < 6) {
    return res.status(400).json({error: "Name, username, and a password (min 6 characters) are required."});
  }

  const existingUser = await findByUsername(cleanUsername);
  if (existingUser) {
    return res.status(409).json({ error: "Username already in use." });
  }
  
  const assignedRole = role === "parent" || role === "child" ? role : "child";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await createUser({
    name: cleanName,
    username: cleanUsername,
    passwordHash,
    role: assignedRole,
  });

  return res.status(201).json({
    message: "User registered successfully",
    user,
  });
})

router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  const cleanUsername = cleanNonEmptyString(username);

  if (!cleanUsername || typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  const user = await findByUsername(cleanUsername);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials." });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials." });
  }

  const payload = {
    id: user.id,
    username: user.username,
    role: user.role,
  };

  const token = jwt.sign(payload, env.jwtSecret, { expiresIn: "1h" });

  return res.status(200).json({
    message: "Login successful",
    token,
  });
});

export default router;