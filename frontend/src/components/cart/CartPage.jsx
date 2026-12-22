import {
  ChefHat,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import {
  getItemId,
  getItemName,
  getItemPrice,
} from "../../utils/cart";

export default function CartPage({
  items,
  total,
  cartLoading,
  onRefresh,
  onQuantityChange,
  onRemove,
  onCheckout,
  onExplore,
}) {
  return (
    <section className="cart-page">
      <div className="cart-page-heading">
        <div>
          <h2>Your cart</h2>
          <p>Everything you're craving, in one place.</p>
        </div>

        <button
          className="secondary-button"
          onClick={onRefresh}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {cartLoading ? (
        <p>Loading cart...</p>
      ) : items.length === 0 ? (
        <div className="empty-cart">
          <ShoppingBag size={38} />
          <h3>Your cart is waiting</h3>
          <p>Ask Genie to find something delicious.</p>

          <button
            className="primary-button"
            onClick={onExplore}
          >
            Explore food
          </button>
        </div>
      ) : (
        <div className="cart-list">
          {items.map((item, index) => {
            const id = getItemId(item);
            const price = getItemPrice(item);
            const quantity = Number(item.quantity || 1);

            return (
              <div
                className="cart-item"
                key={id || index}
              >
                <div className="food-icon">
                  <ChefHat size={22} />
                </div>

                <div className="cart-item-info">
                  <strong>{getItemName(item)}</strong>
                  <span>₹{price.toFixed(2)} each</span>
                </div>

                <div className="quantity-control">
                  <button
                    onClick={() =>
                      onQuantityChange(id, quantity - 1)
                    }
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>

                  <span>{quantity}</span>

                  <button
                    onClick={() =>
                      onQuantityChange(id, quantity + 1)
                    }
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  className="remove-button"
                  onClick={() => onRemove(id)}
                  aria-label="Remove item"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}

          <div className="cart-total">
            <span>Estimated total</span>
            <strong>₹{Number(total).toFixed(2)}</strong>
          </div>

          <button
            className="primary-button full-button"
            onClick={onCheckout}
          >
            Proceed to checkout
            <ShoppingBag size={17} />
          </button>
        </div>
      )}
    </section>
  );
}