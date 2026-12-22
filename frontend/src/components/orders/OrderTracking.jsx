
import {
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Truck,
  ChefHat,
} from "lucide-react";

const STEPS = [
  {
    status: "PLACED",
    label: "Order placed",
    icon: Package,
  },
  {
    status: "ACCEPTED",
    label: "Order accepted",
    icon: CheckCircle2,
  },
  {
    status: "PREPARING",
    label: "Preparing your food",
    icon: ChefHat,
  },
  {
    status: "OUT_FOR_DELIVERY",
    label: "Out for delivery",
    icon: Truck,
  },
  {
    status: "DELIVERED",
    label: "Delivered",
    icon: CheckCircle2,
  },
];

export default function OrderTracking({
  order,
  loading,
  error,
  onRefresh,
}) {
  if (!order) return null;

  const currentIndex = STEPS.findIndex(
    (step) => step.status === order.status
  );

  const cancelled = order.status === "CANCELLED";

  const eta = order.estimated_delivery_at
    ? new Date(order.estimated_delivery_at)
    : null;

  const validEta = eta && !Number.isNaN(eta.getTime());

//   const eta = order.estimated_delivery_at
//   ? new Date(order.estimated_delivery_at)
//   : null;

const formattedEta = eta && !Number.isNaN(eta.getTime())
  ? eta.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    })
  : "Not available";

  return (
    <div className="tracking-card">
      <div className="tracking-header">
        <div>
          <span className="tracking-kicker">LIVE ORDER TRACKING</span>
          <h3>Order #{order.order_id}</h3>
          <p>{order.restaurant || "Your restaurant"}</p>
        </div>

        <button
          type="button"
          className="secondary-button tracking-refresh"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? "Updating..." : "Refresh"}
        </button>
      </div>

      <div className="tracking-status">
        <span>Current status</span>
        <strong>{order.status?.replaceAll("_", " ")}</strong>
      </div>

      {cancelled ? (
        <p className="tracking-cancelled">
          This order has been cancelled.
        </p>
      ) : (
        <div className="tracking-steps">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const completed =
              currentIndex >= 0 && index <= currentIndex;

            const active = index === currentIndex;

            return (
              <div
                className={`tracking-step ${
                  completed ? "completed" : ""
                } ${active ? "active" : ""}`}
                key={step.status}
              >
                <div className="tracking-step-icon">
                  <Icon size={18} />
                </div>

                <div className="tracking-step-text">
                  <strong>{step.label}</strong>
                  {active && <span>Current stage</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="tracking-estimates">
        <div className="tracking-estimate">
          <MapPin size={19} />
          <div>
            <span>Restaurant distance</span>
            <strong>
              {order.estimated_distance_km != null
                ? `${Number(order.estimated_distance_km).toFixed(2)} km`
                : "Unavailable"}
            </strong>
          </div>
        </div>

        <div className="tracking-estimate">
          <ChefHat size={19} />
          <div>
            <span>Preparation time</span>
            <strong>
              {order.estimated_prep_minutes ?? 0} min
            </strong>
          </div>
        </div>

        <div className="tracking-estimate">
          <Truck size={19} />
          <div>
            <span>Travel time</span>
            <strong>
              {order.estimated_delivery_minutes ?? 0} min
            </strong>
          </div>
        </div>

        <div className="tracking-estimate">
          <Clock size={19} />
          <div>
            <span>Estimated arrival</span>
            {/* <strong> */}
              <strong>{formattedEta}</strong>
            {/* </strong> */}
          </div>
        </div>
      </div>

      {error && (
        <p className="tracking-error">{error}</p>
      )}

      <p className="tracking-note">
        {loading
          ? "Checking the latest order status..."
          : "Order status refreshes automatically every 10 seconds."}
      </p>
    </div>
  );
}
