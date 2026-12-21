from sqlalchemy import Column, Float, Integer, String, Text, Boolean
from sqlalchemy.orm import relationship
from app.database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(String(10), primary_key=True)

    name = Column(String(200), nullable=False)
    city = Column(String(100), nullable=False)
    cuisine = Column(String(100), nullable=False)

    description = Column(Text, nullable=True)

    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)

    rating = Column(Float, nullable=False)

    open_hours = Column(String(50), nullable=False)

    is_open = Column(Boolean, default=True, nullable=False)

    price_band = Column(Integer, nullable=False)
