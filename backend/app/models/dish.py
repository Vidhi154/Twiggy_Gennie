from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, Boolean
from sqlalchemy.types import JSON
from app.database import Base
from sqlalchemy.orm import relationship


class Dish(Base):
    __tablename__ = "dishes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    price = Column(Float, nullable=False)
    is_veg = Column(Boolean, default=True, nullable=False)
    is_jain = Column(Boolean, default=False, nullable=False)
    spice_level = Column(Integer, default=1)
    # image_url = Column(String(255), nullable=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)
    ingredients = Column(JSON, default=list, nullable=False)
    allergens = Column(JSON, default=list, nullable=False)
    prep_time = Column(Integer, default=15, nullable=False)  # in minutes

    restaurant = relationship("Restaurant", back_populates="dishes")
