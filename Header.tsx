import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors ${
    isActive ? "text-loop-700" : "text-stone-600 hover:text-loop-700"
  }`;

export default function Header() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-display text-2xl font-bold text-loop-700">Loop</span>
          <span className="hidden text-xs text-stone-500 sm:inline">circular fashion</span>
        </Link>

        <nav className="hidden items-center gap-6 sm:flex">
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>
          <NavLink to="/repair" className={navLinkClass}>
            Revive
          </NavLink>
          {user && (
            <NavLink to="/sell" className={navLinkClass}>
              Sell
            </NavLink>
          )}
          {user && (
            <NavLink to="/orders" className={navLinkClass}>
              Orders
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/cart"
            className="relative rounded-full p-2 text-stone-700 transition-colors hover:bg-loop-50 hover:text-loop-700"
            aria-label="Cart"
          >
            <CartIcon />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-loop-600 px-1 text-[11px] font-semibold text-white">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-stone-600 sm:inline">
                Hi, {user.displayName.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-full border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:border-loop-400 hover:text-loop-700"
              >
                Log out
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="rounded-full bg-loop-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-loop-700"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex items-center gap-4 overflow-x-auto border-t border-stone-100 px-4 py-2 sm:hidden">
        <NavLink to="/shop" className={navLinkClass}>
          Shop
        </NavLink>
        <NavLink to="/repair" className={navLinkClass}>
          Revive
        </NavLink>
        {user && (
          <NavLink to="/sell" className={navLinkClass}>
            Sell
          </NavLink>
        )}
        {user && (
          <NavLink to="/orders" className={navLinkClass}>
            Orders
          </NavLink>
        )}
      </nav>
    </header>
  );
}

function CartIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      className="h-6 w-6"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 1.94-4.708 2.434-7.183.078-.394-.22-.752-.622-.752H6.346m1.18 7.935l-1.18-7.935m0 0L5.106 5.272M6.75 18a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm10.5 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
      />
    </svg>
  );
}
