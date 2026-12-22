
from datetime import datetime, timezone

from app.models.order import Order


ORDER_STATUSES = [
    "PLACED",
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
]


def update_order_status(order: Order):
    """
    Automatically calculate the current order status
    from the time the order was placed.
    """

    if order.status in ("DELIVERED", "CANCELLED"):
        return order

    if not order.created_at:
        return order

    now = datetime.now(timezone.utc)
    created_at = order.created_at

    # SQLite can return a timezone-naive datetime.
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)

    elapsed_seconds = (now - created_at).total_seconds()

    prep_seconds = max(
        0, order.estimated_prep_minutes or 0
    ) * 60

    delivery_seconds = max(
        0, order.estimated_delivery_minutes or 0
    ) * 60

    # Short initial stages make the simulator visible during testing.
    if elapsed_seconds < 30:
        order.status = "PLACED"

    elif elapsed_seconds < 60:
        order.status = "ACCEPTED"

    elif elapsed_seconds < 60 + prep_seconds:
        order.status = "PREPARING"

    elif elapsed_seconds < 60 + prep_seconds + delivery_seconds:
        order.status = "OUT_FOR_DELIVERY"

    else:
        order.status = "DELIVERED"

    return order


# Keep this function for your manual testing endpoint.
def advance_order(order: Order):
    if order.status in ("DELIVERED", "CANCELLED"):
        return order

    try:
        current_index = ORDER_STATUSES.index(order.status)
    except ValueError:
        return order

    if current_index < len(ORDER_STATUSES) - 1:
        order.status = ORDER_STATUSES[current_index + 1]

    return order
