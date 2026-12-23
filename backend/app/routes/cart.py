
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.cart import Cart, CartItem
from app.models.dish import Dish
from app.models.restaurant import Restaurant
from app.guardrails.dietary import validate_dish_for_user

router = APIRouter(prefix="/api/cart", tags=["Cart"])


class AddCartItem(BaseModel):
    dish_id: str
    quantity: int = Field(default=1, ge=1, le=20)
    max_unit_price: float | None = Field(default=None, gt=0)


class UpdateCartItem(BaseModel):
    quantity: int = Field(ge=1, le=20)


def get_or_create_cart(db: Session, user: User):
    cart = db.query(Cart).filter(
        Cart.user_id == user.id
    ).first()

    if cart is None:
        cart = Cart(user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)

    return cart


def cart_response(cart: Cart):
    items = []

    for item in cart.items:
        items.append({
            "dish_id": item.dish_id,
            "name": item.dish.name,
            "quantity": item.quantity,
            "unit_price": item.dish.price,
            "line_total": round(item.quantity * item.dish.price, 2)
        })

    subtotal = sum(item["line_total"] for item in items)

    return {
        "cart_id": cart.id,
        "restaurant_id": cart.restaurant_id,
        "items": items,
        "item_count": sum(item["quantity"] for item in items),
        "subtotal": round(subtotal, 2),
        "total": round(subtotal, 2)
    }


@router.get("")
def view_cart(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    cart = get_or_create_cart(db, user)
    return cart_response(cart)


@router.post("/items")
def add_to_cart(
    data: AddCartItem,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    dish = db.get(Dish, data.dish_id)

    if dish is None or not dish.is_available:
        raise HTTPException(
            status_code=404,
            detail="Dish not found or unavailable"
        )

    restaurant = db.get(Restaurant, dish.restaurant_id)

    if restaurant is None:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found"
        )

    if not restaurant.is_open:
        raise HTTPException(
            status_code=400,
            detail="Restaurant is currently closed"
        )

    validation = validate_dish_for_user(user, dish)

    if not validation["allowed"]:
        raise HTTPException(
            status_code=400,
            detail=validation["reason"]
        )
    if (
        data.max_unit_price is not None
        and dish.price > data.max_unit_price
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                f"This dish costs Rs. {dish.price}, "
                f"which exceeds your per-item budget "
                f"of Rs. {data.max_unit_price}."
            )
        )

    cart = get_or_create_cart(db, user)

    if cart.restaurant_id and cart.restaurant_id != restaurant.id:
        raise HTTPException(
            status_code=400,
            detail="Your cart already contains items from another restaurant. Clear it before switching restaurants."
        )

    cart.restaurant_id = restaurant.id

    existing_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.dish_id == dish.id
    ).first()

    if existing_item:
        new_quantity = existing_item.quantity + data.quantity

        if new_quantity > 20:
            raise HTTPException(
                status_code=400,
                detail="Maximum quantity per dish is 20"
            )
        existing_item.quantity = new_quantity
    else:
        db.add(CartItem(
            cart_id=cart.id,
            dish_id=dish.id,
            quantity=data.quantity
        ))

    db.commit()
    db.refresh(cart)

    return {
        "message": "Item added to cart",
        **cart_response(cart)
    }


@router.patch("/items/{dish_id}")
def update_cart_item(
    dish_id: str,
    data: UpdateCartItem,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    cart = get_or_create_cart(db, user)

    item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.dish_id == dish_id
    ).first()

    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found"
        )
    dish = db.get(Dish, dish_id)
    if dish is None or not dish.is_available:
        raise HTTPException(
            status_code=400,
            detail="Dish is currently unavailable"
        )
    
    restaurant = db.get(Restaurant, dish.restaurant_id)

    if restaurant is None or not restaurant.is_open:
        raise HTTPException(
            status_code=400,
            detail="Restaurant is currently closed"
        )

    validation = validate_dish_for_user(user, item.dish)

    if not validation["allowed"]:
        raise HTTPException(status_code=400, detail=validation["reason"])

    item.quantity = data.quantity
    db.commit()
    db.refresh(cart)

    return cart_response(cart)


@router.delete("/items/{dish_id}")
def remove_cart_item(
    dish_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    cart = get_or_create_cart(db, user)

    item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.dish_id == dish_id
    ).first()

    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found"
        )

    db.delete(item)
    db.flush()

    if not cart.items:
        cart.restaurant_id = None

    db.commit()
    db.refresh(cart)

    return {
        "message": "Item removed",
        **cart_response(cart)
    }


@router.delete("")
def clear_cart(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    cart = get_or_create_cart(db, user)

    for item in list(cart.items):
        db.delete(item)

    cart.restaurant_id = None
    db.commit()

    return {"message": "Cart cleared"}
