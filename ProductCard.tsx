import { Link } from "react-router-dom";
import type { Product } from "../types";
import { discountPct, formatPrice } from "../types";

export default function ProductCard({ product }: { product: Product }) {
  const discount = discountPct(product.priceCents, product.originalPriceCents);

  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow hover:shadow-lg"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-stone-400">
            No image
          </div>
        )}
        {product.aiGenerated && (
          <span className="absolute left-2 top-2 rounded-full bg-loop-700/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            AI Listed
          </span>
        )}
        {discount && (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-loop-700 shadow">
            -{discount}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        {product.brand && (
          <span className="text-xs font-medium uppercase tracking-wide text-stone-400">
            {product.brand}
          </span>
        )}
        <h3 className="line-clamp-2 text-sm font-semibold text-stone-800">{product.title}</h3>
        <div className="mt-1 flex items-center gap-2 text-xs text-stone-500">
          <span>{product.conditionGrade}</span>
          {product.size && (
            <>
              <span aria-hidden>·</span>
              <span>Size {product.size}</span>
            </>
          )}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-base font-bold text-stone-900">
            {formatPrice(product.priceCents)}
          </span>
          {product.originalPriceCents && product.originalPriceCents > product.priceCents && (
            <span className="text-xs text-stone-400 line-through">
              {formatPrice(product.originalPriceCents)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
