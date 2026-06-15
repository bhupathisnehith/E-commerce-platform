import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { discountPct, formatPrice, type Product } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .get<{ product: Product }>(`/products/${id}`)
      .then((res) => setProduct(res.product))
      .catch((err) => {
        setError(err instanceof ApiError && err.status === 404 ? "Product not found." : "Could not load product.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAddToCart() {
    if (!product) return;
    if (!user) {
      navigate("/auth", { state: { from: `/product/${product.id}` } });
      return;
    }
    setAdding(true);
    setMessage(null);
    try {
      await addToCart(product.id);
      setMessage("Added to your bag.");
    } catch {
      setMessage("Could not add to cart. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-stone-500">Loading…</div>;
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-stone-600">{error || "Product not found."}</p>
        <Link to="/shop" className="mt-4 inline-block text-loop-700 hover:underline">
          ← Back to shop
        </Link>
      </div>
    );
  }

  const discount = discountPct(product.priceCents, product.originalPriceCents);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/shop" className="text-sm text-loop-700 hover:underline">
        ← Back to shop
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex aspect-square items-center justify-center text-stone-400">
              No image
            </div>
          )}
        </div>

        <div>
          {product.brand && (
            <span className="text-sm font-medium uppercase tracking-wide text-stone-400">
              {product.brand}
            </span>
          )}
          <h1 className="mt-1 font-display text-3xl font-bold text-stone-900">{product.title}</h1>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-stone-900">
              {formatPrice(product.priceCents)}
            </span>
            {product.originalPriceCents && product.originalPriceCents > product.priceCents && (
              <>
                <span className="text-stone-400 line-through">
                  {formatPrice(product.originalPriceCents)}
                </span>
                {discount && (
                  <span className="rounded-full bg-loop-100 px-2 py-0.5 text-xs font-semibold text-loop-700">
                    -{discount}%
                  </span>
                )}
              </>
            )}
          </div>

          <p className="mt-4 text-stone-700">{product.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-stone-400">Condition</dt>
              <dd className="font-medium text-stone-800">
                {product.conditionGrade} ({product.conditionScore}/100)
              </dd>
            </div>
            {product.size && (
              <div>
                <dt className="text-stone-400">Size</dt>
                <dd className="font-medium text-stone-800">{product.size}</dd>
              </div>
            )}
            {product.color && (
              <div>
                <dt className="text-stone-400">Color</dt>
                <dd className="font-medium text-stone-800">{product.color}</dd>
              </div>
            )}
            <div>
              <dt className="text-stone-400">Category</dt>
              <dd className="font-medium text-stone-800">{product.category}</dd>
            </div>
            <div>
              <dt className="text-stone-400">Sold by</dt>
              <dd className="font-medium text-stone-800">{product.sellerName}</dd>
            </div>
          </dl>

          {product.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <button
            onClick={handleAddToCart}
            disabled={adding}
            className="mt-6 w-full rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-loop-700 disabled:opacity-60 sm:w-auto"
          >
            {adding ? "Adding…" : "Add to bag"}
          </button>
          {message && <p className="mt-2 text-sm text-stone-600">{message}</p>}
        </div>
      </div>
    </div>
  );
}
