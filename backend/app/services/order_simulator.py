
from app.models.order import Order

ORDER_STATUSES = [
    "PLACED",
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "DELIVERED"
]


def advance_order(order: Order):
    if order.status in ("DELIVERED", "CANCELLED"):
        return order

    current_index = ORDER_STATUSES.index(order.status)

    if current_index < len(ORDER_STATUSES) - 1:
        order.status = ORDER_STATUSES[current_index + 1]

    return order
