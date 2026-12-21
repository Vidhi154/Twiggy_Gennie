from sqlalchemy import Column, Integer, String, Float, Text, Boolean, JSON
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), unique=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False )
    hashed_password = Column(String(255), nullable=False)

    city = Column(String(255), nullable=False)
    address = Column(String(255), nullable=True)
    diet = Column(String(255), default="Veg", nullable=False)
    allergies = Column(String(255), default=list, nullable=False)
    budget = Column(Integer, default=100, nullable=False)
    api_token_hash= Column(String(64), 
                        nullable=True,
                        unique=True,
                        index=True)