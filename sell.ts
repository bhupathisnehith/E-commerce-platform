import { Router } from "express";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { CATEGORIES, CONDITION_GRADES, mapProductRow, PRODUCT_COLUMNS, type Product } from "../types/index.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { chatCompletion, type ChatMessage, type ToolDef } from "../lib/ai-gateway.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();
router.use(requireAuth);

// ── AI listing analysis ──────────────────────────────────────────────────────

const AnalyzeInput = z.object({
  imageDataUrl: z.string().min(10),
  note: z.string().optional(),
});

export type ListingDraft = {
  title: string;
  brand: string;
  category: (typeof CATEGORIES)[number];
  description: string;
  conditionGrade: (typeof CONDITION_GRADES)[number];
  conditionScore: number;
  color: string;
  size: string;
  suggestedPriceCents: number;
  originalPriceCents: number;
  tags: string[];
  pricingRationale: string;
};

const SUBMIT_LISTING_TOOL: ToolDef = {
  type: "function",
  function: {
    name: "submit_listing",
    description: "Submit the complete structured listing draft.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Concise, appealing listing title (max ~60 chars)" },
        brand: { type: "string", description: "Best guess at the brand, or 'Unbranded' if unclear" },
        category: { type: "string", enum: CATEGORIES as unknown as string[] },
        description: {
          type: "string",
          description: "2-3 sentence honest, attractive description including any visible wear",
        },
        conditionGrade: { type: "string", enum: CONDITION_GRADES as unknown as string[] },
        conditionScore: {
          type: "number",
          description: "Objective condition score 0-100 based on visible wear",
        },
        color: { type: "string" },
        size: { type: "string", description: "Visible/likely size, or 'One Size' / 'Unknown'" },
        suggestedPriceCents: {
          type: "number",
          description: "Fair resale price in cents based on item type, brand and condition",
        },
        originalPriceCents: {
          type: "number",
          description: "Estimated original retail price in cents",
        },
        tags: { type: "array", items: { type: "string" }, description: "5-8 lowercase search tags" },
        pricingRationale: { type: "string", description: "One short sentence explaining the suggested price" },
      },
      required: [
        "title",
        "brand",
        "category",
        "description",
        "conditionGrade",
        "conditionScore",
        "color",
        "size",
        "suggestedPriceCents",
        "originalPriceCents",
        "tags",
        "pricingRationale",
      ],
    },
  },
};

router.post(
  "/analyze",
  asyncHandler(async (req: AuthedRequest, res) => {
  const parsed = AnalyzeInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const { imageDataUrl, note } = parsed.data;

  if (!process.env.LOVABLE_API_KEY) {
    return res.status(503).json({ error: "AI features are not configured (missing LOVABLE_API_KEY)." });
  }

  const system = [
    "You are Loop's AI listing assistant for a second-hand fashion marketplace.",
    "From the photo, identify the garment, estimate brand, color, size and condition, and write an honest, appealing listing.",
    "Grade condition objectively from visible wear, pilling, stains, fading or damage. Be realistic, not generous.",
    "Price fairly for resale: consider item type, likely brand tier and condition. Suggested price should be well below original retail.",
    "Always call submit_listing exactly once with the complete draft.",
  ].join(" ");

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        {
          type: "text",
          text: note
            ? `Seller note: ${note}\nAnalyse the attached photo and draft the listing.`
            : "Analyse the attached photo and draft the listing.",
        },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ],
    },
  ];

  const { toolCalls } = await chatCompletion({
    messages,
    tools: [SUBMIT_LISTING_TOOL],
    toolChoice: "required",
  });

  const call = toolCalls.find((c) => c.function.name === "submit_listing");
  if (!call) {
    return res.status(502).json({ error: "AI could not analyse this photo. Please try another." });
  }

  const draft = JSON.parse(call.function.arguments) as ListingDraft;
  res.json({ draft });
  }),
);

// ── Create listing ────────────────────────────────────────────────────────────

const CreateInput = z.object({
  title: z.string().min(2),
  brand: z.string().optional(),
  category: z.string(),
  description: z.string(),
  conditionGrade: z.string(),
  conditionScore: z.number().min(0).max(100),
  size: z.string().optional(),
  color: z.string().optional(),
  priceCents: z.number().min(0),
  originalPriceCents: z.number().optional(),
  imageUrl: z.string().optional(),
  tags: z.array(z.string()).default([]),
  aiGenerated: z.boolean().default(false),
});

/** POST /api/sell — publish a new listing owned by the signed-in seller */
router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
  const parsed = CreateInput.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
  }
  const data = parsed.data;

  const { rows: profileRows } = await pool.query(
    "SELECT display_name FROM users WHERE id = $1",
    [req.userId],
  );
  const sellerName = profileRows[0]?.display_name ?? "Member";

  const { rows } = await pool.query(
    `INSERT INTO products (
       seller_id, seller_name, title, brand, category, description,
       condition_grade, condition_score, size, color, price_cents,
       original_price_cents, image_url, tags, ai_generated, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'active')
     RETURNING ${PRODUCT_COLUMNS}`,
    [
      req.userId,
      sellerName,
      data.title,
      data.brand ?? null,
      data.category,
      data.description,
      data.conditionGrade,
      data.conditionScore,
      data.size ?? null,
      data.color ?? null,
      data.priceCents,
      data.originalPriceCents ?? null,
      data.imageUrl ?? null,
      data.tags,
      data.aiGenerated,
    ],
  );

  const product: Product = mapProductRow(rows[0]);
  res.status(201).json({ product });
  }),
);

/** GET /api/sell/mine — listings owned by the signed-in seller */
router.get(
  "/mine",
  asyncHandler(async (req: AuthedRequest, res) => {
  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE seller_id = $1 ORDER BY created_at DESC`,
    [req.userId],
  );
  res.json({ products: rows.map(mapProductRow) });
  }),
);

export default router;
