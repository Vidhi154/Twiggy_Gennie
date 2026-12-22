import "./OrderStatusToast.css";

const STATUS_DETAILS = {
  PLACED: {
    title: "Order placed!",
    message: "Your order has been successfully placed.",
    icon: "🧾",
  },
  ACCEPTED: {
    title: "Order accepted!",
    message: "The restaurant has accepted your order.",
    icon: "✅",
  },
  PREPARING: {
    title: "Preparing your food!",
    message: "The restaurant has started preparing your order.",
    icon: "👨‍🍳",
  },
  OUT_FOR_DELIVERY: {
    title: "Out for delivery!",
    message: "Your order is on its way.",
    icon: "🛵",
  },
  DELIVERED: {
    title: "Order delivered!",
    message: "Enjoy your meal!",
    icon: "🎉",
  },
  CANCELLED: {
    title: "Order cancelled",
    message: "Your order has been cancelled.",
    icon: "❌",
  },
};

export default function OrderStatusToast({ order, onClose }) {
  if (!order) return null;

  const details = STATUS_DETAILS[order.status];

  if (!details) return null;

  return (
    <div className="order-status-toast">
      <div className="toast-icon">{details.icon}</div>

      <div className="toast-content">
        <strong>{details.title}</strong>

        <p>{details.message}</p>

        <span>
          Order #{order.id} · {order.status.replaceAll("_", " ")}
        </span>
      </div>

      <button onClick={onClose} aria-label="Close notification">
        ×
      </button>
    </div>
  );
}