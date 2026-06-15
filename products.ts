import { Router } from "express";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { mapProductRow, PRODUCT_COLUMNS } from "../types/index.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();

const ListQuery = z.object({
  category: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).optional(),
  limit: z.coerce.number().min(1).max(60).optional(),
});

/** GET /api/products — public catalog listing with filters */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = ListQuery.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid query parameters" });
    }
    const { category, search, sort, limit } = parsed.data;

    const conditions: string[] = ["status = 'active'"];
    const params: unknown[] = [];

    if (category && category !== "All") {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(title ILIKE $${idx} OR brand ILIKE $${idx} OR description ILIKE $${idx})`,
      );
    }

    let orderBy = "created_at DESC";
    if (sort === "price_asc") orderBy = "price_cents ASC";
    else if (sort === "price_desc") orderBy = "price_cents DESC";

    params.push(limit ?? 40);
    const limitIdx = params.length;

    const sql = `
      SELECT ${PRODUCT_COLUMNS}
      FROM products
      WHERE ${conditions.join(" AND ")}
      ORDER BY ${orderBy}
      LIMIT $${limitIdx}
    `;

    const { rows } = await pool.query(sql, params);
    res.json({ products: rows.map(mapProductRow) });
  }),
);

/** GET /api/products/:id — single active product */
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1 AND status = 'active'`,
      [req.params.id],
    );
    if (!rows[0]) return res.status(404).json({ error: "Product not found" });
    res.json({ product: mapProductRow(rows[0]) });
  }),
);

export default router;
