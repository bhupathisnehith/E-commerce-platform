import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Product } from "../types";
import ProductCard from "../components/ProductCard";
import ShopperChat from "../components/ShopperChat";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ products: Product[] }>("/products?limit=8")
      .then((res) => setProducts(res.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-loop-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-loop-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-loop-700">
              Circular fashion marketplace
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-stone-900 sm:text-5xl">
              Give great clothes a second life.
            </h1>
            <p className="mt-4 text-lg text-stone-600">
              Buy and sell pre-loved fashion, get AI-powered styling advice, and use
              our repair tool to keep things you already own working longer.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-loop-700"
              >
                Browse the shop
              </Link>
              <Link
                to="/sell"
                className="rounded-full border border-loop-300 bg-white px-6 py-3 text-sm font-semibold text-loop-700 transition-colors hover:border-loop-500"
              >
                Sell with AI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* AI stylist */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <ShopperChat />
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-stone-800">Just landed</h2>
          <Link to="/shop" className="text-sm font-medium text-loop-700 hover:underline">
            View all
          </Link>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-stone-500">Loading products…</p>
        ) : products.length === 0 ? (
          <p className="mt-6 text-sm text-stone-500">
            No products yet. Run the seed script on the backend to add sample items.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Revive callout */}
      <section className="bg-loop-50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-start gap-4 rounded-2xl bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-xl font-bold text-stone-800">
                Something broken? Don't toss it.
              </h3>
              <p className="mt-1 text-sm text-stone-600">
                Our AI repair diagnostician gives you a step-by-step guide and shows
                the environmental impact of fixing instead of replacing.
              </p>
            </div>
            <Link
              to="/repair"
              className="whitespace-nowrap rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-loop-700"
            >
              Diagnose now
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
