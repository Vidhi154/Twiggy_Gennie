import { useEffect, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Utensils,
  Package,
} from "lucide-react";

import {
  getItemName,
  getItemPrice,
} from "../../utils/cart";

export default function RightPanel({
  items,
  total,
  toolCalls,
}) {
  const toolActivityRef = useRef(null);

  useEffect(() => {
    const activityList = toolActivityRef.current;
    if (!activityList) return;

    activityList.scrollTo({
      top: activityList.scrollHeight,
      behavior: "smooth",
    });
  }, [toolCalls]);

  return (
    <aside className="right-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">YOUR ORDER</span>
          <h3>Live cart</h3>
        </div>

        <ShoppingBag size={20} />
      </div>

      <div className="cart-summary">
        <div className="summary-icon">
          <ShoppingBag size={22} />
        </div>

        <div>
          <strong>
            {items.length}{" "}
            {items.length === 1 ? "item" : "items"}
          </strong>
          <span>In your basket</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="panel-empty">
          <Utensils size={28} />
          <p>Your cart is empty.</p>
          <span>
            Ask Genie to discover something delicious.
          </span>
        </div>
      ) : (
        items.map((item, index) => (
          <div
            className="mini-cart-item"
            key={item.dish_id || index}
          >
            <div className="mini-food-icon">
              <ChefHat size={17} />
            </div>

            <div>
              <strong>{getItemName(item)}</strong>
              <span>Qty {item.quantity || 1}</span>
            </div>

            <b>
              ₹
              {(
                getItemPrice(item) *
                Number(item.quantity || 1)
              ).toFixed(0)}
            </b>
          </div>
        ))
      )}

      {items.length > 0 && (
        <div className="mini-total">
          <span>Total</span>
          <strong>₹{Number(total).toFixed(2)}</strong>
        </div>
      )}

      <div className="panel-divider" />

      <div className="panel-heading tools-heading">
        <div>
          <span className="panel-kicker">TRANSPARENCY</span>
          <h3>Tool activity</h3>
        </div>

        <span className="activity-live">LIVE</span>
      </div>

      <div className="tool-activity-list" ref={toolActivityRef}>
        {toolCalls.length === 0 ? (
          <div className="panel-empty tool-empty">
            <Sparkles size={24} />
            <span>
              Tool calls will appear here as Genie works.
            </span>
          </div>
        ) : (
          toolCalls.map((call, index) => (
            <div
              className="tool-row"
              key={`${call.tool}-${index}`}
            >
              <div
                className={`tool-status ${
                  call.status === "success"
                    ? "success"
                    : "failed"
                }`}
              >
                {call.status === "success" ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <AlertCircle size={15} />
                )}
              </div>

              <div>
                <strong>{call.tool}</strong>
                <span>
                  {call.status === "success"
                    ? "Completed"
                    : "Needs attention"}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="panel-footer">
        <ShieldCheck size={15} />
        Secure ordering with dietary checks
      </div>
    </aside>
  );
}