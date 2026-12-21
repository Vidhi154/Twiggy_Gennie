from sqlalchemy import Column, Float, Integer, String, Text, Boolean
from app.database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), index=True, nullable=False)
    description = Column(Text, nullable=True)
    address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False)
    cuisine = Column(String(100), nullable=False)
    rating = Column(Float, default=0.0)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    is_open = Column(Boolean, default=True, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

