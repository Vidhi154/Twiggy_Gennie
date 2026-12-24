import { Moon, ShoppingBag, Sun } from "lucide-react";

export default function Topbar({
  activeTab,
  itemCount,
  onOpenCart,
  colorTheme,
  onToggleTheme,
}) {
  const nextTheme = colorTheme === "light" ? "dark" : "light";

  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">
          {activeTab === "chat"
            ? "Genie assistant"
            : activeTab === "orders"
              ? "My orders"
              : activeTab === "profile"
                ? "Delivery address"
                : "Your shopping cart"}
        </div>

        <div className="topbar-subtitle">
          <span className="online-dot" />
          Connected to Twiggy API
        </div>
      </div>

      <div className="topbar-actions">
        <button
          className="theme-toggle-button"
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${nextTheme} theme`}
          title={`Switch to ${nextTheme} theme`}
        >
          {colorTheme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          <span>{nextTheme === "dark" ? "Dark mode" : "Light mode"}</span>
        </button>

        <button
          className="cart-top-button"
          onClick={onOpenCart}
        >
          <ShoppingBag size={18} />
          Cart
          <span>{itemCount}</span>
        </button>
      </div>
    </header>
  );
}