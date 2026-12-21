from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Float, Text, Boolean, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    total_price = Column(Float, nullable=False)
    status = Column(String(50), default="PLACED", nullable=False)  # pending, confirmed, preparing, delivered, cancelled
    created_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc))
    # updated_at = Column(DateTime(timezone=True), nullable=False)

    # user = relationship("User", back_populates="orders")
    # restaurant = relationship("Restaurant", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")

class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    dish_id = Column(Integer, nullable=False)
    dish_name = Column(String(255), nullable=False)
    quantity = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)  # price at the time of order
    # dish_details = Column(JSON, nullable=False)  # store dish details at the time of order

    order = relationship("Order", back_populates="items")
    # dish = relationship("Dish")

class OrderConfirmation(Base):
    __tablename__ = "order_confirmations"

    id = Column(String(64), primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    cart_hash = Column(String(64), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used_at = Column(DateTime(timezone=True), nullable=True)
    # order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    # confirmation_code = Column(String(255), nullable=False)
    # created_at = Column(DateTime(timezone=True),
    #                     default=lambda: datetime.now(timezone.utc))