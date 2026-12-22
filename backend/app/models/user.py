from sqlalchemy import Column, Integer, String, Float, Text, Boolean, JSON
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    username = Column(String(255), unique=True, index=True, nullable=True)

    email = Column(String(255), unique=True, index=True, nullable=False)

    hashed_password = Column(String(255), nullable=True)

    city = Column(String(100), nullable=False)
    

    address = Column(String(500), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    diet = Column(String(30), default="veg", nullable=False)

    allergens = Column(JSON, default=list, nullable=False)

    budget = Column(Float, default=500, nullable=False)

    api_token_hash = Column(
        String(64),
        nullable=True,
        unique=True,
        index=True
    )
