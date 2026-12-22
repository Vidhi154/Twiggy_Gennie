
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  XCircle,
  ShoppingBag,
} from "lucide-react";
import OrderTracking from "./OrderTracking";
export default function OrderConfirmation({
  confirmationId,
  orderPreview,
  placedOrder,
  loading,
  onConfirm,
  onRefreshPreview,
  onCancel,
  
  trackedOrder,
    trackingLoading,
    trackingError,
    onTrack,
    onRefreshTracking,
}) {
  // Show order preview before placing the order
  if (confirmationId && !placedOrder) {
    const items = orderPreview?.items || [];

    return (
      <div className="confirmation-box">
        <div className="confirmation-heading">
          <AlertCircle size={21} />
          <strong>Order preview ready</strong>
        </div>

        <p className="confirmation-description">
          Please review your order carefully before confirming.
        </p>

        <div className="order-preview-details">
          <h3>
            <ShoppingBag size={18} />
            Order Summary
          </h3>

          <div className="restaurant-details">
            <span>Restaurant</span>
            <strong>
              {orderPreview?.restaurant || "Restaurant"}
            </strong>
          </div>

          <div className="order-items">
            {items.length > 0 ? (
              items.map((item, index) => (
                <div
                  className="order-item-row"
                  key={item.dish_id || index}
                >
                  <div className="order-item-info">
                    <strong>
                      {item.name || "Dish name unavailable"}
                    </strong>

                    <span>
                      Quantity: {item.quantity}
                    </span>

                    <span>
                      Unit price: ₹
                      {Number(item.unit_price || 0).toFixed(2)}
                    </span>
                  </div>

                  <strong className="item-total">
                    ₹
                    {Number(
                      item.line_total ??
                      Number(item.unit_price || 0) *
                        Number(item.quantity || 0)
                    ).toFixed(2)}
                  </strong>
                </div>
              ))
            ) : (
              <p>No items found in this preview.</p>
            )}
          </div>

          <div className="order-total">
            <span>Total Amount</span>
            <strong>
              ₹{Number(orderPreview?.total || 0).toFixed(2)}
            </strong>
          </div>
        </div>

        {orderPreview?.high_value_order && (
          <div className="high-value-warning">
            This order exceeds ₹2,000. Please review the amount
            carefully before confirming.
          </div>
        )}

        <div className="confirmation-actions">
          <button
            type="button"
            className="primary-button"
            onClick={onConfirm}
            disabled={loading || items.length === 0}
          >
            <CheckCircle2 size={17} />
            {loading
              ? "Placing order..."
              : "Confirm and place order"}
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={onCancel}
            disabled={loading}
          >
            <XCircle size={17} />
            Cancel order
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={onRefreshPreview}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh preview
          </button>
        </div>
      </div>
    );
  }

  // Show success after order placement
//   if (placedOrder) {
//     return (
//       <div className="confirmation-box success-box">
//         <div className="confirmation-heading">
//           <CheckCircle2 size={22} />
//           <strong>Order placed successfully!</strong>
//         </div>

//         <div className="order-preview-details">
//           <p>
//             <strong>Order ID:</strong> #{placedOrder.id}
//           </p>

//           <p>
//             <strong>Restaurant:</strong>{" "}
//             {placedOrder.restaurant || "Restaurant"}
//           </p>

//           <p>
//             <strong>Total:</strong> ₹
//             {Number(placedOrder.total || 0).toFixed(2)}
//           </p>

//           <p>
//             <strong>Status:</strong> {placedOrder.status}
//           </p>
//         </div>

//         <button
//           type="button"
//           className="primary-button"
//           onClick={onTrack}
//           disabled={loading}
//         >
//           Track my order
//         </button>
//       </div>
//     );
//   }

if (placedOrder) {
  return (
    <div className="confirmation-box success-box">
      <div className="confirmation-heading">
        <CheckCircle2 size={22} />
        <strong>Order placed successfully!</strong>
      </div>

      <div className="order-preview-details">
        <p>
          <strong>Order ID:</strong> #{placedOrder.id}
        </p>

        <p>
          <strong>Restaurant:</strong>{" "}
          {placedOrder.restaurant || "Restaurant"}
        </p>

        <p>
          <strong>Total:</strong> ₹
          {Number(placedOrder.total || 0).toFixed(2)}
        </p>

        <p>
          <strong>Status:</strong> {placedOrder.status}
        </p>
      </div>

      <button
        type="button"
        className="primary-button"
        onClick={onTrack}
        disabled={trackingLoading}
      >
        {trackingLoading
          ? "Loading tracking..."
          : "Track my order"}
      </button>

      {trackedOrder && (
        <OrderTracking
          order={trackedOrder}
          loading={trackingLoading}
          error={trackingError}
          onRefresh={onRefreshTracking}
        />
      )}
    </div>
  );
}

  return null;
}
