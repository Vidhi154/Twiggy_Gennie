import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";

import OrderTracking from "./OrderTracking";

const STATUS_ICONS = {
  PLACED: Package,
  ACCEPTED: CheckCircle2,
  PREPARING: ChefHat,
  OUT_FOR_DELIVERY: Truck,
  DELIVERED: CheckCircle2,
  CANCELLED: XCircle,
};

function canCancelOrder(status) {
  return status === "PLACED" || status === "ACCEPTED";
}

function formatOrderDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

async function requestOrders(api) {
  const response = await api.get("/api/orders");
  const data = response.data;
  const orders = Array.isArray(data) ? data : data.orders;

  if (!Array.isArray(orders)) {
    throw new Error("The orders response was invalid.");
  }

  return orders;
}

export default function OrdersPage({
  api,
  onOpenCart,
  onCartUpdated,
}) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      const nextOrders = await requestOrders(api);
      setError("");
      setOrders(nextOrders);
    } catch (err) {
      console.error("Order history loading failed:", err);
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  const loadOrder = useCallback(async (orderId) => {
    try {
      const response = await api.get(`/api/orders/${orderId}`);
      const nextOrder = response.data;

      setSelectedOrder(nextOrder);
      setOrders((previous) =>
        previous.map((order) =>
          (order.order_id || order.id) === orderId
            ? nextOrder
            : order
        )
      );
      setError("");
    } catch (err) {
      console.error("Order details loading failed:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load this order."
      );
    }
  }, [api]);

  useEffect(() => {
    let active = true;

    requestOrders(api)
      .then((nextOrders) => {
        if (!active) return;
        setOrders(nextOrders);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        console.error("Order history loading failed:", err);
        setError(
          err.response?.data?.detail ||
          err.message ||
          "Unable to load your orders."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api]);

  useEffect(() => {
    const orderId = selectedOrder?.order_id || selectedOrder?.id;

    if (!orderId || !canCancelOrder(selectedOrder.status) &&
        !["PREPARING", "OUT_FOR_DELIVERY"].includes(selectedOrder.status)) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      loadOrder(orderId);
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [selectedOrder?.order_id, selectedOrder?.id, selectedOrder?.status, loadOrder, loadOrders]);

  async function addItemToCart(item) {
    if (!item.dish_id) {
      setError("This order item cannot be added to the cart.");
      return;
    }

    setActionLoading(`add-${item.dish_id}`);
    setError("");
    setNotice("");

    try {
      await api.post("/api/cart/items", {
        dish_id: item.dish_id,
        quantity: item.quantity || 1,
      });
      await onCartUpdated();
      setNotice(`${item.dish_name} added to your cart.`);
    } catch (err) {
      console.error("Adding order item to cart failed:", err);
      setError(
        err.response?.data?.detail ||
        "Could not add this item to your cart."
      );
    } finally {
      setActionLoading("");
    }
  }

  async function cancelOrder() {
    const orderId = selectedOrder?.order_id || selectedOrder?.id;

    if (!orderId || !canCancelOrder(selectedOrder.status)) return;

    if (!window.confirm(`Cancel order #${orderId}?`)) return;

    setActionLoading(`cancel-${orderId}`);
    setError("");
    setNotice("");

    try {
      await api.post(`/api/orders/${orderId}/cancel`);
      await loadOrder(orderId);
      await loadOrders();
      setNotice(`Order #${orderId} was cancelled.`);
    } catch (err) {
      console.error("Order cancellation failed:", err);
      setError(
        err.response?.data?.detail ||
        "Could not cancel this order."
      );
    } finally {
      setActionLoading("");
    }
  }

  return (
    <section className="orders-page">
      <div className="orders-heading">
        <div>
          <h2>My Orders</h2>
          <p>Review, track, and manage your orders.</p>
        </div>

        <button
          type="button"
          className="orders-refresh"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <p className="orders-error" role="alert">{error}</p>}
      {notice && <p className="orders-notice" role="status">{notice}</p>}

      {loading ? (
        <div className="orders-loading">Loading your orders...</div>
      ) : selectedOrder ? (
        <div className="order-detail">
          <button
            type="button"
            className="orders-back"
            onClick={() => {
              setSelectedOrder(null);
              setError("");
              setNotice("");
            }}
          >
            ← Back to all orders
          </button>

          <div className="order-detail-heading">
            <div>
              <h3>
                {selectedOrder.restaurant || "Restaurant"}
              </h3>
              <p>
                Order #{selectedOrder.order_id || selectedOrder.id} ·{" "}
                {formatOrderDate(selectedOrder.created_at)}
              </p>
            </div>
            <span className={`order-status ${selectedOrder.status?.toLowerCase()}`}>
              {selectedOrder.status?.replaceAll("_", " ")}
            </span>
          </div>

          <div className="orders-detail-items">
            <h4>Items</h4>
            {(selectedOrder.items || []).map((item, index) => (
              <div
                className="orders-detail-item"
                key={`${item.dish_id || item.dish_name}-${index}`}
              >
                <div>
                  <strong>{item.dish_name || "Food item"}</strong>
                  <span>
                    Qty {item.quantity} · ₹
                    {Number(item.price || 0).toFixed(2)} each
                  </span>
                </div>
                <button
                  type="button"
                  className="order-action-button"
                  onClick={() => addItemToCart(item)}
                  disabled={Boolean(actionLoading)}
                >
                  <Plus size={15} />
                  {actionLoading === `add-${item.dish_id}`
                    ? "Adding..."
                    : "Add to cart"}
                </button>
              </div>
            ))}
          </div>

          <div className="orders-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onOpenCart}
            >
              <ShoppingBag size={16} />
              Manage cart items
            </button>

            {canCancelOrder(selectedOrder.status) && (
              <button
                type="button"
                className="order-cancel-button"
                onClick={cancelOrder}
                disabled={Boolean(actionLoading)}
              >
                <XCircle size={16} />
                {actionLoading.startsWith("cancel-")
                  ? "Cancelling..."
                  : "Cancel order"}
              </button>
            )}
          </div>

          <OrderTracking
            order={selectedOrder}
            loading={false}
            error=""
            onRefresh={() =>
              loadOrder(selectedOrder.order_id || selectedOrder.id)
            }
          />
        </div>
      ) : orders.length === 0 ? (
        <div className="orders-empty">
          <Package size={42} />
          <h3>No orders yet</h3>
          <p>Your completed and active orders will appear here.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const id = order.order_id || order.id;
            const Icon = STATUS_ICONS[order.status] || Clock;

            return (
              <article className="order-card" key={id}>
                <div className="order-card-top">
                  <div className="order-icon">
                    <Icon size={21} />
                  </div>

                  <div className="order-info">
                    <h3>{order.restaurant || "Restaurant"}</h3>
                    <p>
                      Order #{id} · {formatOrderDate(order.created_at)}
                    </p>
                  </div>

                  <span className={`order-status ${order.status?.toLowerCase()}`}>
                    {order.status?.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="order-card-bottom">
                  <div>
                    <strong>
                      ₹{Number(order.total_amount ?? order.total ?? 0).toFixed(2)}
                    </strong>
                    <p>{order.items?.length || 0} items</p>
                  </div>

                  <button
                    type="button"
                    className="order-track-btn"
                    onClick={() => setSelectedOrder(order)}
                  >
                    View order
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
