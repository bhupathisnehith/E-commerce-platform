export default function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-loop-50/50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <h3 className="font-display text-xl font-bold text-loop-700">Loop</h3>
            <p className="mt-2 max-w-xs text-sm text-stone-600">
              A circular fashion marketplace — buy, sell, and repair to keep great
              things in use longer.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-stone-800">Marketplace</h4>
            <ul className="mt-2 space-y-1 text-sm text-stone-600">
              <li>Shop pre-loved fashion</li>
              <li>Sell with AI listings</li>
              <li>AI personal stylist</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-stone-800">Revive</h4>
            <ul className="mt-2 space-y-1 text-sm text-stone-600">
              <li>AI repair diagnosis</li>
              <li>Step-by-step guides</li>
              <li>Track your impact</li>
            </ul>
          </div>
        </div>
        <p className="mt-8 text-xs text-stone-400">
          © {new Date().getFullYear()} Loop. Built as a full-stack demo project.
        </p>
      </div>
    </footer>
  );
}
