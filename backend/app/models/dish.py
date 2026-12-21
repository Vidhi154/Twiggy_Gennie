from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, Boolean
from sqlalchemy.types import JSON
from app.database import Base
from sqlalchemy.orm import relationship


class Dish(Base):
    __tablename__ = "dishes"

    id = Column(String(10), primary_key=True)

    restaurant_id = Column(
        String(10),
        ForeignKey("restaurants.id"),
        nullable=False,
        index=True
    )

    name = Column(String(200), nullable=False)

    veg_type = Column(
        String(20),
        nullable=False
    )

    jain_friendly = Column(
        Boolean,
        default=False,
        nullable=False
    )

    spice_level = Column(Integer, nullable=False)

    allergens = Column(
        JSON,
        default=list,
        nullable=False
    )

    price = Column(Float, nullable=False)

    prep_minutes = Column(Integer, nullable=False)

    rating = Column(Float, nullable=False)

    is_available = Column(
        Boolean,
        default=True,
        nullable=False
    )

    restaurant = relationship("Restaurant")
