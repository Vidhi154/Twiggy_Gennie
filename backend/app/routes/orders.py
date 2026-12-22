
# import hashlib
# import json
# import secrets

# from datetime import datetime, timedelta, timezone

# from fastapi import APIRouter, Depends, HTTPException
# from pydantic import BaseModel
# from sqlalchemy.orm import Session

# from app.database import get_db
# from app.core.auth import get_current_user
# from app.models.user import User
# from app.models.cart import Cart
# from app.models.restaurant import Restaurant
# from app.models.order import Order, OrderItem, OrderConfirmation
# from app.guardrails.dietary import validate_dish_for_user
# from app.services.order_simulator import advance_order
# router = APIRouter(prefix="/api/orders", tags=["Orders"])


# class PlaceOrderRequest(BaseModel):
#     confirmation_id: str
#     confirmed: bool


# def get_cart(db: Session, user: User):
#     cart = db.query(Cart).filter(
#         Cart.user_id == user.id
#     ).first()

#     if cart is None or not cart.items:
#         raise HTTPException(
#             status_code=400,
#             detail="Your cart is empty."
#         )

#     return cart


# def calculate_total(cart):
#     return round(
#         sum(item.dish.price * item.quantity for item in cart.items),
#         2
#     )


# def make_cart_hash(cart):
#     cart_data = {
#         "restaurant_id": cart.restaurant_id,
#         "items": sorted([
#             {
#                 "dish_id": item.dish_id,
#                 "quantity": item.quantity,
#                 "price": item.dish.price
#             }
#             for item in cart.items
#         ], key=lambda x: x["dish_id"])
#     }

#     raw = json.dumps(cart_data, sort_keys=True)
#     return hashlib.sha256(raw.encode()).hexdigest()


# def validate_cart(db: Session, user: User, cart: Cart):
#     restaurant = db.get(Restaurant, cart.restaurant_id)

#     if restaurant is None:
#         raise HTTPException(
#             status_code=400,
#             detail="Restaurant not found."
#         )

#     if not restaurant.is_open:
#         raise HTTPException(
#             status_code=400,
#             detail="Restaurant is currently closed."
#         )

#     for item in cart.items:
#         dish = item.dish

#         if dish is None or not dish.is_available:
#             raise HTTPException(
#                 status_code=400,
#                 detail=f"Dish {item.dish_id} is unavailable."
#             )

#         result = validate_dish_for_user(user, dish)

#         if not result["allowed"]:
#             raise HTTPException(
#                 status_code=400,
#                 detail=f"{dish.name}: {result['reason']}"
#             )

#     return restaurant


# @router.post("/preview")
# def preview_order(
#     db: Session = Depends(get_db),
#     user: User = Depends(get_current_user)
# ):
#     cart = get_cart(db, user)
#     restaurant = validate_cart(db, user, cart)

#     total = calculate_total(cart)

#     confirmation_id = secrets.token_urlsafe(32)

#     confirmation = OrderConfirmation(
#         id=confirmation_id,
#         user_id=user.id,
#         cart_hash=make_cart_hash(cart),
#         expires_at=datetime.now(timezone.utc) + timedelta(minutes=5)
#     )

#     db.add(confirmation)
#     db.commit()

#     return {
#         "message": "Order preview created. User confirmation is required.",
#         "confirmation_id": confirmation_id,
#         "restaurant": restaurant.name,
#         "items": [
#             {
#                 "dish_id": item.dish_id,
#                 "name": item.dish.name,
#                 "quantity": item.quantity,
#                 "unit_price": item.dish.price,
#                 "line_total": round(
#                     item.quantity * item.dish.price, 2
#                 )
#             }
#             for item in cart.items
#         ],
#         "total": total,
#         "high_value_order": total > 2000,
#         "confirmation_expires_in_seconds": 300,
#         "next_step": (
#             "Ask the user for explicit confirmation before placing."
#         )
#     }


# @router.post("/place")
# def place_order(
#     data: PlaceOrderRequest,
#     db: Session = Depends(get_db),
#     user: User = Depends(get_current_user)
# ):
#     if not data.confirmed:
#         raise HTTPException(
#             status_code=400,
#             detail="User confirmation is required."
#         )

#     confirmation = db.query(OrderConfirmation).filter(
#         OrderConfirmation.id == data.confirmation_id,
#         OrderConfirmation.user_id == user.id
#     ).with_for_update().first()

#     if confirmation is None:
#         raise HTTPException(
#             status_code=400,
#             detail="Invalid confirmation ID."
#         )

#     if confirmation.used_at is not None:
#         raise HTTPException(
#             status_code=400,
#             detail="This confirmation has already been used."
#         )

#     expiry = confirmation.expires_at

#     # SQLite may return a naive datetime.
#     if expiry.tzinfo is None:
#         expiry = expiry.replace(tzinfo=timezone.utc)

#     if expiry <= datetime.now(timezone.utc):
#         raise HTTPException(
#             status_code=400,
#             detail="Confirmation has expired. Please preview again."
#         )

#     cart = get_cart(db, user)
#     validate_cart(db, user, cart)

#     if make_cart_hash(cart) != confirmation.cart_hash:
#         raise HTTPException(
#             status_code=400,
#             detail="Cart changed after preview. Please preview again."
#         )

#     total = calculate_total(cart)

#     order = Order(
#         user_id=user.id,
#         restaurant_id=cart.restaurant_id,
#         total_amount=total,
#         status="PLACED"
#     )

#     db.add(order)
#     db.flush()

#     for item in cart.items:
#         db.add(OrderItem(
#             order_id=order.id,
#             dish_id=item.dish_id,
#             dish_name=item.dish.name,
#             price=item.dish.price,
#             quantity=item.quantity
#         ))

#     confirmation.used_at = datetime.now(timezone.utc)

#     # Empty the cart after successful order creation.
#     for item in list(cart.items):
#         db.delete(item)

#     cart.restaurant_id = None

#     db.commit()
#     db.refresh(order)

#     return {
#         "message": "Order placed successfully!",
#         "order_id": order.id,
#         "restaurant_id": order.restaurant_id,
#         "total": order.total_amount,
#         "status": order.status
#     }


# @router.post("/{order_id}/simulate")
# def simulate_order(
#     order_id: int,
#     db: Session = Depends(get_db),
#     user: User = Depends(get_current_user)
# ):
#     order = db.query(Order).filter(
#         Order.id == order_id,
#         Order.user_id == user.id
#     ).first()

#     if not order:
#         raise HTTPException(404, "Order not found")

#     if order.status in ["DELIVERED", "CANCELLED"]:
#         raise HTTPException(
#             400,
#             "Order has already reached a final status"
#         )

#     advance_order(order)
#     db.commit()
#     db.refresh(order)

#     return {
#         "order_id": order.id,
#         "status": order.status,
#         "message": "Order status updated"
#     }


# @router.post("/{order_id}/cancel")
# def cancel_order(
#     order_id: int,
#     db: Session = Depends(get_db),
#     user: User = Depends(get_current_user)
# ):
#     order = db.query(Order).filter(
#         Order.id == order_id,
#         Order.user_id == user.id
#     ).first()

#     if not order:
#         raise HTTPException(404, "Order not found")

#     if order.status not in ["PLACED", "ACCEPTED"]:
#         raise HTTPException(
#             400,
#             "Order cannot be cancelled after preparation starts"
#         )

#     order.status = "CANCELLED"
#     db.commit()
#     db.refresh(order)

#     return {
#         "order_id": order.id,
#         "status": order.status,
#         "message": "Order cancelled successfully"
#     }

# @router.get("")
# def get_my_orders(
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     orders = (
#         db.query(Order)
#         .filter(Order.user_id == current_user.id)
#         .order_by(Order.created_at.desc())
#         .all()
#     )

#     return [
#         {
#             "order_id": order.id,
#             "restaurant_id": order.restaurant_id,
#             "total_amount": order.total_amount,
#             "status": order.status,
#             "created_at": order.created_at,
#             "items": [
#                 {
#                     "dish_id": item.dish_id,
#                     "dish_name": item.dish_name,
#                     "price": item.price,
#                     "quantity": item.quantity
#                 }
#                 for item in order.items
#             ]
#         }
#         for order in orders
#     ]

# @router.get("/{order_id}")
# def get_order(
#     order_id: int,
#     db: Session = Depends(get_db),
#     user: User = Depends(get_current_user)
# ):
#     order = db.query(Order).filter(
#         Order.id == order_id,
#         Order.user_id == user.id
#     ).first()

#     if order is None:
#         raise HTTPException(
#             status_code=404,
#             detail="Order not found."
#         )

#     return {
#         "order_id": order.id,
#         "restaurant_id": order.restaurant_id,
#         "total": order.total_amount,
#         "status": order.status,
#         "created_at": order.created_at,
#         "items": [
#             {
#                 "dish_id": item.dish_id,
#                 "name": item.dish_name,
#                 "quantity": item.quantity,
#                 "price": item.price
#             }
#             for item in order.items
#         ]
#     }


import hashlib
import json
import secrets

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.cart import Cart
from app.models.restaurant import Restaurant
from app.models.order import Order, OrderItem, OrderConfirmation
from app.guardrails.dietary import validate_dish_for_user
from app.services.order_simulator import advance_order


router = APIRouter(prefix="/api/orders", tags=["Orders"])


class PlaceOrderRequest(BaseModel):
    confirmation_id: str
    confirmed: bool


def get_cart(db: Session, user: User):
    cart = db.query(Cart).filter(
        Cart.user_id == user.id
    ).first()

    if cart is None or not cart.items:
        raise HTTPException(
            status_code=400,
            detail="Your cart is empty."
        )

    return cart


def calculate_total(cart):
    return round(
        sum(item.dish.price * item.quantity for item in cart.items),
        2
    )


def make_cart_hash(cart):
    cart_data = {
        "restaurant_id": cart.restaurant_id,
        "items": sorted(
            [
                {
                    "dish_id": item.dish_id,
                    "quantity": item.quantity,
                    "price": item.dish.price
                }
                for item in cart.items
            ],
            key=lambda x: x["dish_id"]
        )
    }

    raw = json.dumps(cart_data, sort_keys=True)
    return hashlib.sha256(raw.encode()).hexdigest()


def validate_cart(db: Session, user: User, cart: Cart):
    restaurant = db.get(Restaurant, cart.restaurant_id)

    if restaurant is None:
        raise HTTPException(
            status_code=400,
            detail="Restaurant not found."
        )

    if not restaurant.is_open:
        raise HTTPException(
            status_code=400,
            detail="Restaurant is currently closed."
        )

    for item in cart.items:
        dish = item.dish

        if dish is None or not dish.is_available:
            raise HTTPException(
                status_code=400,
                detail=f"Dish {item.dish_id} is unavailable."
            )

        result = validate_dish_for_user(user, dish)

        if not result["allowed"]:
            raise HTTPException(
                status_code=400,
                detail=f"{dish.name}: {result['reason']}"
            )

    return restaurant


def serialize_order(order: Order):
    return {
        "order_id": order.id,
        "restaurant_id": order.restaurant_id,
        "total_amount": order.total_amount,
        "status": order.status,
        "created_at": order.created_at,
        "items": [
            {
                "dish_id": item.dish_id,
                "dish_name": item.dish_name,
                "price": item.price,
                "quantity": item.quantity,
                "line_total": round(
                    item.price * item.quantity, 2
                )
            }
            for item in order.items
        ]
    }


# --------------------------------------------------
# 1. PREVIEW ORDER
# --------------------------------------------------

@router.post("/preview")
def preview_order(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    cart = get_cart(db, user)
    restaurant = validate_cart(db, user, cart)

    total = calculate_total(cart)

    confirmation_id = secrets.token_urlsafe(32)

    confirmation = OrderConfirmation(
        id=confirmation_id,
        user_id=user.id,
        cart_hash=make_cart_hash(cart),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5)
    )

    db.add(confirmation)
    db.commit()

    return {
        "message": "Order preview created. User confirmation is required.",
        "confirmation_id": confirmation_id,
        "restaurant": restaurant.name,
        "items": [
            {
                "dish_id": item.dish_id,
                "name": item.dish.name,
                "quantity": item.quantity,
                "unit_price": item.dish.price,
                "line_total": round(
                    item.quantity * item.dish.price, 2
                )
            }
            for item in cart.items
        ],
        "total": total,
        "high_value_order": total > 2000,
        "confirmation_expires_in_seconds": 300,
        "next_step": "Ask the user for explicit confirmation before placing."
    }


# --------------------------------------------------
# 2. PLACE ORDER
# --------------------------------------------------

@router.post("/place")
def place_order(
    data: PlaceOrderRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    if not data.confirmed:
        raise HTTPException(
            status_code=400,
            detail="User confirmation is required."
        )

    confirmation = db.query(OrderConfirmation).filter(
        OrderConfirmation.id == data.confirmation_id,
        OrderConfirmation.user_id == user.id
    ).with_for_update().first()

    if confirmation is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid confirmation ID."
        )

    if confirmation.used_at is not None:
        raise HTTPException(
            status_code=400,
            detail="This confirmation has already been used."
        )

    expiry = confirmation.expires_at

    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)

    if expiry <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Confirmation has expired. Please preview again."
        )

    cart = get_cart(db, user)
    restaurant=validate_cart(db, user, cart)

    if make_cart_hash(cart) != confirmation.cart_hash:
        raise HTTPException(
            status_code=400,
            detail="Cart changed after preview. Please preview again."
        )

    total = calculate_total(cart)

    order = Order(
        user_id=user.id,
        restaurant_id=cart.restaurant_id,
        total_amount=total,
        status="PLACED"
    )

    db.add(order)
    db.flush()

    for item in cart.items:
        db.add(
            OrderItem(
                order_id=order.id,
                dish_id=item.dish_id,
                dish_name=item.dish.name,
                price=item.dish.price,
                quantity=item.quantity
            )
        )

    confirmation.used_at = datetime.now(timezone.utc)

    for item in list(cart.items):
        db.delete(item)

    cart.restaurant_id = None

    db.commit()
    db.refresh(order)

    return {
        "message": "Order placed successfully!",
        "order_id": order.id,
        "restaurant_id": order.restaurant_id,
        "restaurant": restaurant.name,
        "total": order.total_amount,
        "status": order.status
    }


# --------------------------------------------------
# 3. GET ALL MY PREVIOUS ORDERS
# --------------------------------------------------

@router.get("")
def get_my_orders(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    orders = (
        db.query(Order)
        .options(selectinload(Order.items))
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    return {
        "count": len(orders),
        "orders": [
            serialize_order(order)
            for order in orders
        ]
    }


# --------------------------------------------------
# 4. GET A SPECIFIC ORDER
# --------------------------------------------------

@router.get("/{order_id}")
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    order = (
        db.query(Order)
        .options(selectinload(Order.items))
        .filter(
            Order.id == order_id,
            Order.user_id == user.id
        )
        .first()
    )

    if order is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found."
        )

    return serialize_order(order)


# --------------------------------------------------
# 5. SIMULATE ORDER STATUS
# --------------------------------------------------

@router.post("/{order_id}/simulate")
def simulate_order(
    order_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found."
        )

    if order.status in ["DELIVERED", "CANCELLED"]:
        raise HTTPException(
            status_code=400,
            detail="Order has already reached a final status."
        )

    advance_order(order)

    db.commit()
    db.refresh(order)

    return {
        "order_id": order.id,
        "status": order.status,
        "message": "Order status updated."
    }


# --------------------------------------------------
# 6. CANCEL ORDER
# --------------------------------------------------

@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found."
        )

    if order.status not in ["PLACED", "ACCEPTED"]:
        raise HTTPException(
            status_code=400,
            detail="Order cannot be cancelled after preparation starts."
        )

    order.status = "CANCELLED"

    db.commit()
    db.refresh(order)

    return {
        "order_id": order.id,
        "status": order.status,
        "message": "Order cancelled successfully."
    }
