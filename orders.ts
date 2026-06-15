import { Router } from "express";

import { pool } from "../db/pool.js";
import type { OrderSummary } from "../types/index.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();
router.use(requireAuth);

/** GET /api/orders — order history for the signed-in user */
router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { rows: orderRows } = await pool.query(
      `SELECT id, total_cents, status, created_at
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.userId],
    );

    const orders: OrderSummary[] = [];
    for (const o of orderRows) {
      const { rows: itemRows } = await pool.query(
        `SELECT id, title, image_url, price_cents, quantity
         FROM order_items
         WHERE order_id = $1`,
        [o.id],
      );
      orders.push({
        id: o.id,
        totalCents: o.total_cents,
        status: o.status,
        createdAt: o.created_at instanceof Date ? o.created_at.toISOString() : o.created_at,
        items: itemRows.map((it) => ({
          id: it.id,
          title: it.title,
          imageUrl: it.image_url,
          priceCents: it.price_cents,
          quantity: it.quantity,
        })),
      });
    }

    res.json({ orders });
  }),
);

export default router;
