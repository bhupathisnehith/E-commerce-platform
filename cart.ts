import { Router } from "express";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { mapProductRow, PRODUCT_COLUMNS, type CartLine } from "../types/index.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();
router.use(requireAuth);

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapCartRow(row: any): CartLine {
  return {
    id: row.cart_item_id,
    quantity: row.quantity,
    product: mapProductRow(row),
  };
}

const CART_SELECT = `
  ci.id AS cart_item_id, ci.quantity, ${PRODUCT_COLUMNS.split(",").map((c) => `p.${c.trim()}`).join(", ")}
`;

/** GET /api/cart */
router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { rows } = await pool.query(
      `SELECT ${CART_SELECT}
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1
       ORDER BY ci.created_at ASC`,
      [req.userId],
    );
    res.json({ cart: rows.map(mapCartRow) });
  }),
);

const AddInput = z.object({ productId: z.string().uuid() });

/** POST /api/cart — add 1 of a product, or increment if already present */
router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = AddInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid productId" });
    const { productId } = parsed.data;

    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, 1)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + 1`,
      [req.userId, productId],
    );
    res.json({ ok: true });
  }),
);

const QuantityInput = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(0).max(20),
});

/** PUT /api/cart — set quantity (0 deletes the line) */
router.put(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = QuantityInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
    const { productId, quantity } = parsed.data;

    if (quantity <= 0) {
      await pool.query(
        "DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2",
        [req.userId, productId],
      );
    } else {
      await pool.query(
        "UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3",
        [quantity, req.userId, productId],
      );
    }
    res.json({ ok: true });
  }),
);

const RemoveInput = z.object({ productId: z.string().uuid() });

/** DELETE /api/cart — remove a line entirely */
router.delete(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = RemoveInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid productId" });
    const { productId } = parsed.data;

    await pool.query(
      "DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2",
      [req.userId, productId],
    );
    res.json({ ok: true });
  }),
);

/** POST /api/cart/checkout — turn cart into a paid order, then clear it */
router.post(
  "/checkout",
  asyncHandler(async (req: AuthedRequest, res) => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const { rows: cartRows } = await client.query(
        `SELECT ${CART_SELECT}
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.user_id = $1`,
        [req.userId],
      );
      const cart = cartRows.map(mapCartRow);
      if (cart.length === 0) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "Your cart is empty." });
      }

      const total = cart.reduce((s, l) => s + l.product.priceCents * l.quantity, 0);

      const { rows: orderRows } = await client.query(
        `INSERT INTO orders (user_id, total_cents, status) VALUES ($1, $2, 'paid') RETURNING id`,
        [req.userId, total],
      );
      const orderId = orderRows[0].id;

      for (const line of cart) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, title, image_url, price_cents, quantity)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            orderId,
            line.product.id,
            line.product.title,
            line.product.imageUrl,
            line.product.priceCents,
            line.quantity,
          ],
        );
      }

      await client.query("DELETE FROM cart_items WHERE user_id = $1", [req.userId]);

      await client.query("COMMIT");
      res.json({ orderId });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }),
);

export default router;
