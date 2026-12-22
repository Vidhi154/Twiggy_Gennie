from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Float, Text, Boolean, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    restaurant_id = Column(
        String(10),
        ForeignKey("restaurants.id"),
        nullable=False
    )

    total_amount = Column(Float, nullable=False)

    status = Column(
        String(40),
        default="PLACED",
        nullable=False
    )
    
    estimated_distance_km = Column(Float, default=0.0)

    estimated_prep_minutes = Column(Integer, default=0)

    estimated_delivery_minutes = Column(Integer, default=0)

    estimated_delivery_at = Column(DateTime(timezone=True))


    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan"
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True)

    order_id = Column(
        Integer,
        ForeignKey("orders.id"),
        nullable=False
    )

    dish_id = Column(
        String(10),
        ForeignKey("dishes.id"),
        nullable=False
    )

    dish_name = Column(String(200), nullable=False)

    price = Column(Float, nullable=False)

    quantity = Column(Integer, nullable=False)

    order = relationship(
        "Order",
        back_populates="items"
    )


class OrderConfirmation(Base):
    __tablename__ = "order_confirmations"

    id = Column(String(64), primary_key=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    cart_hash = Column(String(64), nullable=False)

    expires_at = Column(
        DateTime(timezone=True),
        nullable=False
    )

    used_at = Column(
        DateTime(timezone=True),
        nullable=True
    )
