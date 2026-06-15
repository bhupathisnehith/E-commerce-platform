import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { formatPrice, type OrderSummary } from "../types";

export default function Orders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const justOrderedId = (location.state as { justOrderedId?: string } | null)?.justOrderedId;

  useEffect(() => {
    api
      .get<{ orders: OrderSummary[] }>("/orders", true)
      .then((res) => setOrders(res.orders))
      .catch(() => setError("Could not load your orders."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-stone-900">Order history</h1>

      {justOrderedId && (
        <div className="mt-4 rounded-xl bg-loop-50 p-3 text-sm text-loop-800">
          Thanks! Your order has been placed.
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-stone-500">Loading…</p>
      ) : error ? (
        <p className="mt-6 text-sm text-red-600">{error}</p>
      ) : orders.length === 0 ? (
        <div className="mt-8 text-center">
          <p className="text-stone-500">You haven't placed any orders yet.</p>
          <Link to="/shop" className="mt-4 inline-block text-loop-700 hover:underline">
            Browse the shop
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className={`rounded-2xl border p-4 ${
                order.id === justOrderedId ? "border-loop-400 bg-loop-50/50" : "border-stone-200 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div>
                  <p className="text-xs text-stone-400">Order #{order.id.slice(0, 8)}</p>
                  <p className="text-sm text-stone-600">
                    {new Date(order.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-stone-400">{order.status}</p>
                  <p className="font-bold text-stone-900">{formatPrice(order.totalCents)}</p>
                </div>
              </div>

              <ul className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 text-sm">
                    <div className="h-12 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <span className="flex-1 text-stone-700">{item.title}</span>
                    <span className="text-stone-500">
                      {item.quantity} × {formatPrice(item.priceCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
