import { useState, type FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import type { Product } from "../types";
import ProductCard from "./ProductCard";

type ChatMessage = { role: "user" | "assistant"; content: string };

const STARTER_PROMPTS = [
  "Something warm for a winter weekend trip",
  "A versatile blazer for work under $60",
  "A gift for a friend who loves vintage denim",
];

export default function ShopperChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const next = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await api.post<{ reply: string; products: Product[] }>("/shopper", {
        messages: next,
      });
      setMessages([...next, { role: "assistant", content: res.reply }]);
      setProducts(res.products);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "The AI stylist is unavailable right now. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  return (
    <div className="rounded-2xl border border-loop-200 bg-white p-4 sm:p-6">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-loop-600 text-white">
          ✦
        </span>
        <div>
          <h3 className="font-display text-lg font-bold text-stone-800">AI Personal Stylist</h3>
          <p className="text-xs text-stone-500">Tell me what you're looking for</p>
        </div>
      </div>

      {messages.length === 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => send(p)}
              className="rounded-full border border-stone-200 px-3 py-1.5 text-xs text-stone-600 transition-colors hover:border-loop-400 hover:text-loop-700"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl px-3 py-2 text-sm ${
                m.role === "user"
                  ? "ml-auto max-w-[85%] bg-loop-600 text-white"
                  : "max-w-[90%] bg-stone-100 text-stone-800"
              }`}
            >
              {m.content}
            </div>
          ))}
          {loading && (
            <div className="max-w-[90%] rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-500">
              Thinking…
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {products.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. a cozy sweater for under $40"
          className="flex-1 rounded-full border border-stone-300 px-4 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-full bg-loop-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-loop-700 disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
