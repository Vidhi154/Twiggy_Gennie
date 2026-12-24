import {
  LogOut,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Utensils,
  Package,
} from "lucide-react";

export default function Sidebar({
  profile,
  activeTab,
  setActiveTab,
  itemCount,
  onLogout,
}) {
  const initial = (
    profile?.username ||
    profile?.email ||
    "G"
  ).slice(0, 1).toUpperCase();

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <Utensils size={22} />
        </div>

        <span>
          twiggy<span className="brand-dot">.</span>
        </span>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <button
        className={`nav-item ${
          activeTab === "chat" ? "active" : ""
        }`}
        onClick={() => setActiveTab("chat")}
      >
        <MessageCircle size={18} />
        Genie chat
      </button>

      <button
        className={`nav-item ${
          activeTab === "cart" ? "active" : ""
        }`}
        onClick={() => setActiveTab("cart")}
      >
        <ShoppingBag size={18} />
        My cart

        {itemCount > 0 && (
          <span className="nav-count">{itemCount}</span>
        )}
      </button>
      <button
        className={`nav-item ${activeTab === "orders" ? "active" : ""}`}
        onClick={() => setActiveTab("orders")}
      >
        <Package size={18} />
        My orders
      </button>
      <button
        className={`nav-item ${activeTab === "profile" ? "active" : ""}`}
        onClick={() => setActiveTab("profile")}
      >
        <MapPin size={18} />
        Delivery address
      </button>

      <div className="sidebar-bottom">
        <div className="profile-card">
          <div className="avatar">{initial}</div>

          <div className="profile-info">
            <strong>
              {profile?.username || "My profile"}
            </strong>

            <span>
              {profile?.city || "Your location"}
            </span>
          </div>

          <button
            className="icon-button"
            title="Logout"
            onClick={onLogout}
          >
            <LogOut size={16} />
          </button>
        </div>

        <div className="security-tag">
          <ShieldCheck size={14} />
          Dietary guardrails enabled
        </div>
      </div>
    </aside>
  );
}