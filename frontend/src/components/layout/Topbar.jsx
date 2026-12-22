import { ShoppingBag } from "lucide-react";

export default function Topbar({
  activeTab,
  itemCount,
  onOpenCart,
}) {
  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">
          {activeTab === "chat"
            ? "Genie assistant"
            : activeTab === "orders"
              ? "My orders"
              : "Your shopping cart"}
        </div>

        <div className="topbar-subtitle">
          <span className="online-dot" />
          Connected to Twiggy API
        </div>
      </div>

      <button
        className="cart-top-button"
        onClick={onOpenCart}
      >
        <ShoppingBag size={18} />
        Cart
        <span>{itemCount}</span>
      </button>
    </header>
  );
}