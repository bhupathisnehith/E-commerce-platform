import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { mapUserRow } from "../types/index.js";
import { requireAuth, signToken, type AuthedRequest } from "../middleware/auth.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();

const RegisterInput = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  displayName: z.string().min(1).max(60).optional(),
});

const LoginInput = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const parsed = RegisterInput.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    }
    const { email, password, displayName } = parsed.data;

    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
      email.toLowerCase(),
    ]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const name = displayName?.trim() || email.split("@")[0] || "Member";

    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, display_name, avatar_url`,
      [email.toLowerCase(), passwordHash, name],
    );

    const user = mapUserRow(rows[0]);
    const token = signToken({ sub: user.id, email: user.email });
    res.status(201).json({ token, user });
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const parsed = LoginInput.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    }
    const { email, password } = parsed.data;

    const { rows } = await pool.query(
      "SELECT id, email, password_hash, display_name, avatar_url FROM users WHERE email = $1",
      [email.toLowerCase()],
    );
    const row = rows[0];
    if (!row) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = mapUserRow(row);
    const token = signToken({ sub: user.id, email: user.email });
    res.json({ token, user });
  }),
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const { rows } = await pool.query(
      "SELECT id, email, display_name, avatar_url FROM users WHERE id = $1",
      [req.userId],
    );
    if (!rows[0]) return res.status(404).json({ error: "User not found" });
    res.json({ user: mapUserRow(rows[0]) });
  }),
);

export default router;
