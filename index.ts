export const CATEGORIES = [
  "Jackets",
  "Coats",
  "Knitwear",
  "Shirts",
  "Dresses",
  "Denim",
  "Shoes",
  "Bags",
  "Accessories",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CONDITION_GRADES = [
  "Like New",
  "Excellent",
  "Very Good",
  "Good",
  "Fair",
] as const;

export type ConditionGrade = (typeof CONDITION_GRADES)[number];

export type Product = {
  id: string;
  sellerId: string | null;
  sellerName: string;
  title: string;
  brand: string | null;
  category: string;
  description: string;
  conditionGrade: string;
  conditionScore: number;
  size: string | null;
  color: string | null;
  priceCents: number;
  originalPriceCents: number | null;
  imageUrl: string | null;
  tags: string[];
  aiGenerated: boolean;
  status: string;
  createdAt: string;
};

export type CartLine = {
  id: string;
  quantity: number;
  product: Product;
};

export type OrderSummary = {
  id: string;
  totalCents: number;
  status: string;
  createdAt: string;
  items: {
    id: string;
    title: string;
    imageUrl: string | null;
    priceCents: number;
    quantity: number;
  }[];
};

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
};

export type ListingDraft = {
  title: string;
  brand: string;
  category: string;
  description: string;
  conditionGrade: string;
  conditionScore: number;
  color: string;
  size: string;
  suggestedPriceCents: number;
  originalPriceCents: number;
  tags: string[];
  pricingRationale: string;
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

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function discountPct(price: number, original?: number | null): number | null {
  if (!original || original <= price) return null;
  return Math.round(((original - price) / original) * 100);
}
