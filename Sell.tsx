import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { CATEGORIES, CONDITION_GRADES, type ListingDraft, type Product } from "../types";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

type FormState = {
  title: string;
  brand: string;
  category: string;
  description: string;
  conditionGrade: string;
  conditionScore: number;
  size: string;
  color: string;
  priceCents: number;
  originalPriceCents: number;
  tags: string;
  imageUrl: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  brand: "",
  category: CATEGORIES[0],
  description: "",
  conditionGrade: CONDITION_GRADES[2],
  conditionScore: 70,
  size: "",
  color: "",
  priceCents: 0,
  originalPriceCents: 0,
  tags: "",
  imageUrl: "",
};

export default function Sell() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [aiGenerated, setAiGenerated] = useState(false);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [myListings, setMyListings] = useState<Product[]>([]);

  useEffect(() => {
    api
      .get<{ products: Product[] }>("/sell/mine", true)
      .then((res) => setMyListings(res.products))
      .catch(() => setMyListings([]));
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setImageDataUrl(dataUrl);
    setForm((f) => ({ ...f, imageUrl: dataUrl }));
    setAiGenerated(false);
  }

  async function handleAnalyze() {
    if (!imageDataUrl) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await api.post<{ draft: ListingDraft }>(
        "/sell/analyze",
        { imageDataUrl, note: note || undefined },
        true,
      );
      const draft = res.draft;
      setForm({
        title: draft.title,
        brand: draft.brand,
        category: draft.category,
        description: draft.description,
        conditionGrade: draft.conditionGrade,
        conditionScore: draft.conditionScore,
        size: draft.size,
        color: draft.color,
        priceCents: draft.suggestedPriceCents,
        originalPriceCents: draft.originalPriceCents,
        tags: draft.tags.join(", "),
        imageUrl: imageDataUrl,
      });
      setAiGenerated(true);
    } catch (err) {
      setAnalyzeError(
        err instanceof ApiError ? err.message : "Could not analyze this photo. Please try again.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setPublishing(true);
    setPublishError(null);
    try {
      const tags = form.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const res = await api.post<{ product: Product }>(
        "/sell",
        {
          title: form.title,
          brand: form.brand || undefined,
          category: form.category,
          description: form.description,
          conditionGrade: form.conditionGrade,
          conditionScore: form.conditionScore,
          size: form.size || undefined,
          color: form.color || undefined,
          priceCents: Math.round(form.priceCents),
          originalPriceCents: form.originalPriceCents ? Math.round(form.originalPriceCents) : undefined,
          imageUrl: form.imageUrl || undefined,
          tags,
          aiGenerated,
        },
        true,
      );

      setMyListings((prev) => [res.product, ...prev]);
      setForm(EMPTY_FORM);
      setImageDataUrl(null);
      setAiGenerated(false);
      setNote("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setPublishError(
        err instanceof ApiError ? err.message : "Could not publish your listing. Please try again.",
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-stone-900">Sell an item</h1>
      <p className="mt-2 text-stone-600">
        Upload a photo and let AI draft the listing, or fill in the details yourself.
      </p>

      {/* AI analysis */}
      <div className="mt-6 rounded-2xl border border-loop-200 bg-white p-5">
        <h2 className="font-display text-lg font-bold text-stone-800">AI listing assistant</h2>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row">
          <label className="flex h-32 w-32 flex-shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-stone-300 text-center text-xs text-stone-400 hover:border-loop-400">
            {imageDataUrl ? (
              <img src={imageDataUrl} alt="Preview" className="h-full w-full object-cover" />
            ) : (
              <span>Click to upload a photo</span>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="flex-1">
            <label className="block text-sm font-medium text-stone-700">
              Note for the AI (optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. slight stain on the left sleeve, bought in Japan"
              rows={2}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!imageDataUrl || analyzing}
              className="mt-3 rounded-full bg-loop-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-loop-700 disabled:opacity-50"
            >
              {analyzing ? "Analyzing…" : "Analyze with AI"}
            </button>
            {analyzeError && <p className="mt-2 text-sm text-red-600">{analyzeError}</p>}
            {aiGenerated && (
              <p className="mt-2 text-sm text-loop-700">
                ✓ AI draft applied below — review and edit before publishing.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Listing form */}
      <form onSubmit={handlePublish} className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-display text-lg font-bold text-stone-800">Listing details</h2>

        <div>
          <label className="block text-sm font-medium text-stone-700">Title</label>
          <input
            required
            minLength={2}
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-stone-700">Brand</label>
            <input
              value={form.brand}
              onChange={(e) => updateField("brand", e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700">Category</label>
            <select
              value={form.category}
              onChange={(e) => updateField("category", e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700">Description</label>
          <textarea
            required
            rows={3}
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-stone-700">Condition</label>
            <select
              value={form.conditionGrade}
              onChange={(e) => updateField("conditionGrade", e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            >
              {CONDITION_GRADES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700">
              Condition score (0-100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.conditionScore}
              onChange={(e) => updateField("conditionScore", Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-stone-700">Size</label>
            <input
              value={form.size}
              onChange={(e) => updateField("size", e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700">Color</label>
            <input
              value={form.color}
              onChange={(e) => updateField("color", e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-stone-700">Price (USD)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.priceCents / 100}
              onChange={(e) => updateField("priceCents", Number(e.target.value) * 100)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700">
              Original price (USD, optional)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.originalPriceCents / 100}
              onChange={(e) => updateField("originalPriceCents", Number(e.target.value) * 100)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700">Tags (comma-separated)</label>
          <input
            value={form.tags}
            onChange={(e) => updateField("tags", e.target.value)}
            placeholder="denim, jacket, vintage"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
          />
        </div>

        {publishError && <p className="text-sm text-red-600">{publishError}</p>}

        <button
          type="submit"
          disabled={publishing}
          className="w-full rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-loop-700 disabled:opacity-60 sm:w-auto"
        >
          {publishing ? "Publishing…" : "Publish listing"}
        </button>
      </form>

      {/* My listings */}
      {myListings.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-lg font-bold text-stone-800">Your listings</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {myListings.map((p) => (
              <div
                key={p.id}
                onClick={() => navigate(`/product/${p.id}`)}
                className="cursor-pointer overflow-hidden rounded-xl border border-stone-200 bg-white"
              >
                <div className="aspect-square bg-stone-100">
                  {p.imageUrl && (
                    <img src={p.imageUrl} alt={p.title} className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="p-2">
                  <p className="line-clamp-1 text-sm font-medium text-stone-800">{p.title}</p>
                  <p className="text-xs text-stone-500">${(p.priceCents / 100).toFixed(0)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
