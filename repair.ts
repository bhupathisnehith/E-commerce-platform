import { Router } from "express";
import { z } from "zod";

import { chatCompletion, type ChatMessage, type ToolDef } from "../lib/ai-gateway.js";
import { asyncHandler } from "../lib/async-handler.js";

const router = Router();

const DiagnoseInput = z.object({
  appliance: z.string().min(1),
  symptom: z.string().min(3),
  imageDataUrl: z.string().optional(),
});

const SUBMIT_DIAGNOSIS_TOOL: ToolDef = {
  type: "function",
  function: {
    name: "submit_diagnosis",
    description: "Submit the complete structured repair diagnosis. Always call this exactly once.",
    parameters: {
      type: "object",
      properties: {
        identifiedItem: {
          type: "string",
          description: "What the device most likely is, based on photo + description",
        },
        likelyCause: { type: "string", description: "The single most probable root cause" },
        alternativeCauses: {
          type: "array",
          items: { type: "string" },
          description: "Other plausible causes, most likely first",
        },
        confidence: { type: "number", description: "Confidence in the primary diagnosis, 0-100" },
        repairabilityScore: {
          type: "number",
          description: "How repairable this is by a motivated non-expert, 0-100",
        },
        difficulty: { type: "string", enum: ["easy", "moderate", "advanced"] },
        estimatedMinutes: { type: "number", description: "Rough hands-on time in minutes" },
        safetyLevel: {
          type: "string",
          enum: ["safe", "caution", "call_a_pro"],
          description:
            "call_a_pro if it involves mains capacitors, gas, refrigerant, sealed batteries, or high-voltage risk",
        },
        safetyNotes: {
          type: "array",
          items: { type: "string" },
          description: "Concrete safety warnings the user must follow",
        },
        toolsNeeded: { type: "array", items: { type: "string" } },
        partsNeeded: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              approxCostUsd: { type: "number" },
              searchTerm: { type: "string", description: "A term to search marketplaces for" },
            },
            required: ["name", "approxCostUsd", "searchTerm"],
          },
        },
        steps: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              detail: { type: "string" },
              warning: { type: "string" },
            },
            required: ["title", "detail"],
          },
        },
        impact: {
          type: "object",
          properties: {
            co2SavedKg: { type: "number", description: "Estimated kg CO2e avoided vs buying a replacement" },
            eWasteSavedKg: { type: "number", description: "Estimated kg of e-waste diverted from landfill" },
            moneySavedUsd: { type: "number", description: "Estimated money saved vs replacement" },
          },
          required: ["co2SavedKg", "eWasteSavedKg", "moneySavedUsd"],
        },
      },
      required: [
        "identifiedItem",
        "likelyCause",
        "alternativeCauses",
        "confidence",
        "repairabilityScore",
        "difficulty",
        "estimatedMinutes",
        "safetyLevel",
        "safetyNotes",
        "toolsNeeded",
        "partsNeeded",
        "steps",
        "impact",
      ],
    },
  },
};

export type Diagnosis = {
  identifiedItem: string;
  likelyCause: string;
  alternativeCauses: string[];
  confidence: number;
  repairabilityScore: number;
  difficulty: "easy" | "moderate" | "advanced";
  estimatedMinutes: number;
  safetyLevel: "safe" | "caution" | "call_a_pro";
  safetyNotes: string[];
  toolsNeeded: string[];
  partsNeeded: { name: string; approxCostUsd: number; searchTerm: string }[];
  steps: { title: string; detail: string; warning?: string }[];
  impact: { co2SavedKg: number; eWasteSavedKg: number; moneySavedUsd: number };
};

/** POST /api/repair/diagnose — public AI repair diagnosis */
router.post(
  "/diagnose",
  asyncHandler(async (req, res) => {
  const parsed = DiagnoseInput.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
  }
  const { appliance, symptom, imageDataUrl } = parsed.data;

  if (!process.env.LOVABLE_API_KEY) {
    return res.status(503).json({ error: "AI features are not configured (missing LOVABLE_API_KEY)." });
  }

  const system = [
    "You are ReviveAI, an expert appliance & electronics repair diagnostician whose mission is to reduce e-waste.",
    "Diagnose the most likely fault and produce a safe, ordered, step-by-step repair guide for a careful DIYer.",
    "Be honest about confidence. If the repair involves mains capacitors, refrigerant/gas, sealed lithium batteries, microwave magnetrons, or other high-voltage / serious hazards, set safetyLevel to 'call_a_pro' and keep steps limited to safe diagnostic checks only.",
    "Estimate environmental impact realistically based on the device class (small electronics ~ a few kg CO2e, large appliances tens of kg).",
  ].join(" ");

  const textPart = {
    type: "text" as const,
    text:
      `Device: ${appliance}\n` +
      `Reported symptom: ${symptom}\n` +
      (imageDataUrl
        ? "A photo is attached — use it to identify the model class, visible damage, and accessible parts."
        : "No photo provided — diagnose from the description."),
  };

  const userContent = imageDataUrl
    ? [textPart, { type: "image_url" as const, image_url: { url: imageDataUrl } }]
    : [textPart];

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "user", content: userContent },
  ];

  const { toolCalls } = await chatCompletion({
    messages,
    tools: [SUBMIT_DIAGNOSIS_TOOL],
    toolChoice: "required",
  });

  const call = toolCalls.find((c) => c.function.name === "submit_diagnosis");
  if (!call) {
    return res.status(502).json({ error: "AI did not return a diagnosis. Please try again." });
  }

  const diagnosis = JSON.parse(call.function.arguments) as Diagnosis;
  res.json({ diagnosis });
  }),
);

export default router;
