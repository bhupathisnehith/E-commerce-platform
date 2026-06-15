import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api, ApiError } from "../lib/api";
import { formatPrice } from "../types";

export default function Cart() {
  const { cart, loading, setQuantity, removeFromCart, refresh } = useCart();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = cart.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0);

  async function handleCheckout() {
    setCheckingOut(true);
    setError(null);
    try {
      const res = await api.post<{ orderId: string }>("/cart/checkout", undefined, true);
      await refresh();
      navigate("/orders", { state: { justOrderedId: res.orderId } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Checkout failed. Please try again.");
    } finally {
      setCheckingOut(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-stone-500">Loading your bag…</div>;
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-stone-900">Your bag is empty</h1>
        <p className="mt-2 text-stone-500">Find something you'll love.</p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white hover:bg-loop-700"
        >
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-stone-900">Your bag</h1>

      <div className="mt-6 space-y-4">
        {cart.map((line) => (
          <div
            key={line.id}
            className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4"
          >
            <Link
              to={`/product/${line.product.id}`}
              className="h-24 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-stone-100"
            >
              {line.product.imageUrl && (
                <img
                  src={line.product.imageUrl}
                  alt={line.product.title}
                  className="h-full w-full object-cover"
                />
              )}
            </Link>

            <div className="flex flex-1 flex-col justify-between">
              <div>
                <Link
                  to={`/product/${line.product.id}`}
                  className="font-medium text-stone-800 hover:text-loop-700"
                >
                  {line.product.title}
                </Link>
                <p className="text-sm text-stone-500">
                  {line.product.brand && `${line.product.brand} · `}
                  {line.product.conditionGrade}
                  {line.product.size && ` · Size ${line.product.size}`}
                </p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity(line.product.id, line.quantity - 1)}
                    className="h-7 w-7 rounded-full border border-stone-300 text-sm text-stone-600 hover:border-loop-400"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm">{line.quantity}</span>
                  <button
                    onClick={() => setQuantity(line.product.id, line.quantity + 1)}
                    className="h-7 w-7 rounded-full border border-stone-300 text-sm text-stone-600 hover:border-loop-400"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-stone-900">
                    {formatPrice(line.product.priceCents * line.quantity)}
                  </span>
                  <button
                    onClick={() => removeFromCart(line.product.id)}
                    className="text-xs text-stone-400 hover:text-red-500"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4">
        <span className="text-sm font-medium text-stone-600">Total</span>
        <span className="text-xl font-bold text-stone-900">{formatPrice(total)}</span>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button
        onClick={handleCheckout}
        disabled={checkingOut}
        className="mt-4 w-full rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-loop-700 disabled:opacity-60"
      >
        {checkingOut ? "Placing order…" : "Checkout"}
      </button>
      <p className="mt-2 text-center text-xs text-stone-400">
        This is a demo checkout — no real payment is processed.
      </p>
    </div>
  );
}
