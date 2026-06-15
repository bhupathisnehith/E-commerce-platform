import { Router } from "express";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { mapProductRow, PRODUCT_COLUMNS, type Product } from "../types/index.js";
import { chatCompletion, type ChatMessage, type ToolDef } from "../lib/ai-gateway.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();

const ShopperInput = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .min(1)
    .max(20),
});

const SEARCH_CATALOG_TOOL: ToolDef = {
  type: "function",
  function: {
    name: "search_catalog",
    description:
      "Search the live second-hand catalog. Returns matching items with id, title, brand, price, condition and category.",
    parameters: {
      type: "object",
      properties: {
        keywords: {
          type: "string",
          description: "Free-text search across title, brand, description and tags",
        },
        category: {
          type: "string",
          description:
            "One of: Jackets, Coats, Knitwear, Shirts, Dresses, Denim, Shoes, Bags, Accessories, Other",
        },
        maxPriceUsd: { type: "number", description: "Maximum price in US dollars" },
        minConditionScore: { type: "number", description: "Minimum acceptable condition score 0-100" },
      },
      required: ["keywords"],
    },
  },
};

async function searchCatalog(args: {
  keywords?: string;
  category?: string;
  maxPriceUsd?: number;
  minConditionScore?: number;
}): Promise<Product[]> {
  const conditions: string[] = ["status = 'active'"];
  const params: unknown[] = [];

  if (args.category) {
    params.push(args.category);
    conditions.push(`category = $${params.length}`);
  }
  if (typeof args.maxPriceUsd === "number") {
    params.push(Math.round(args.maxPriceUsd * 100));
    conditions.push(`price_cents <= $${params.length}`);
  }
  if (typeof args.minConditionScore === "number") {
    params.push(args.minConditionScore);
    conditions.push(`condition_score >= $${params.length}`);
  }
  if (args.keywords && args.keywords.trim()) {
    params.push(`%${args.keywords.trim()}%`);
    const idx = params.length;
    conditions.push(`(title ILIKE $${idx} OR brand ILIKE $${idx} OR description ILIKE $${idx})`);
  }

  const sql = `
    SELECT ${PRODUCT_COLUMNS}
    FROM products
    WHERE ${conditions.join(" AND ")}
    LIMIT 8
  `;

  const { rows } = await pool.query(sql, params);
  return rows.map(mapProductRow);
}

/**
 * Conversational AI personal shopper. Public — browsing requires no account.
 * The model uses a real catalog-search tool, so it can only recommend items
 * that actually exist in the database.
 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
  const parsed = ShopperInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });

  if (!process.env.LOVABLE_API_KEY) {
    return res.status(503).json({ error: "AI features are not configured (missing LOVABLE_API_KEY)." });
  }

  const system = [
    "You are Loop's AI personal shopper — a warm, sharp stylist for a curated second-hand fashion marketplace.",
    "Understand the shopper's intent (occasion, recipient, budget, style, size) from natural language.",
    "ALWAYS call search_catalog to find real items before recommending anything. Never invent products.",
    "Recommend 1-4 items that genuinely fit, and explain in one short sentence WHY each works.",
    "If nothing fits, say so honestly and suggest how they could broaden the search.",
    "Celebrate the circular angle briefly when natural (giving clothes a second life). Keep replies concise and friendly — no markdown headers, no bullet symbols.",
  ].join(" ");

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    ...parsed.data.messages.map((m) => ({ role: m.role, content: m.content }) as ChatMessage),
  ];

  const collected = new Map<string, Product>();

  // Up to 6 steps: model may call search_catalog multiple times before replying.
  let finalText = "";
  for (let step = 0; step < 6; step++) {
    const { content, toolCalls } = await chatCompletion({
      messages,
      tools: [SEARCH_CATALOG_TOOL],
      toolChoice: "auto",
    });

    if (toolCalls.length === 0) {
      finalText = content;
      break;
    }

    // Record the assistant's tool-call turn, then execute each tool and
    // append tool results so the model can use them on the next step.
    messages.push({ role: "assistant", content: content || "", tool_calls: toolCalls });

    for (const call of toolCalls) {
      if (call.function.name !== "search_catalog") continue;
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments);
      } catch {
        // ignore malformed args
      }
      const products = await searchCatalog(args);
      for (const p of products) collected.set(p.id, p);

      messages.push({
        role: "tool",
        tool_call_id: call.id,
        name: "search_catalog",
        content: JSON.stringify({
          items: products.map((p) => ({
            id: p.id,
            title: p.title,
            brand: p.brand,
            category: p.category,
            priceUsd: p.priceCents / 100,
            condition: p.conditionGrade,
            conditionScore: p.conditionScore,
            size: p.size,
            color: p.color,
          })),
        }),
      });
    }
  }

  res.json({
    reply:
      finalText.trim() ||
      "I had trouble putting that together — could you tell me a bit more about what you're after?",
    products: Array.from(collected.values()),
  });
  }),
);

export default router;
