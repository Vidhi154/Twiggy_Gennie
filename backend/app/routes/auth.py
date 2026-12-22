
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field, model_validator
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.auth_session import AuthSession
from app.models.user import User


router = APIRouter(prefix="/api/auth", tags=["Authentication"])
SESSION_LIFETIME = timedelta(days=30)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)

    hashed = hashlib.scrypt(
        password.encode(),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=64
    )

    return f"scrypt${salt.hex()}${hashed.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, salt_hex, hash_hex = stored_hash.split("$")

        if algorithm != "scrypt":
            return False

        salt = bytes.fromhex(salt_hex)
        expected_hash = bytes.fromhex(hash_hex)

        actual_hash = hashlib.scrypt(
            password.encode(),
            salt=salt,
            n=2**14,
            r=8,
            p=1,
            dklen=64
        )

        return secrets.compare_digest(actual_hash, expected_hash)

    except (ValueError, TypeError):
        return False


def create_token():
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    return token, token_hash


def create_auth_session(db: Session, user: User):
    token, token_hash = create_token()
    now = datetime.now(timezone.utc)

    user.api_token_hash = token_hash
    db.add(
        AuthSession(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=now + SESSION_LIFETIME
        )
    )

    return token


class SignupRequest(BaseModel):
    username: str = Field(min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    city: str = Field(min_length=1, max_length=100)
    address: str | None = None

    latitude: float | None = None
    longitude: float | None = None

    diet: Literal["veg", "nonveg", "jain", "eggetarian"] = "veg"

    allergens: list[str] = Field(default_factory=list)

    budget: float = Field(default=500, gt=0)

    @model_validator(mode="after")
    def validate_coordinates(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Both latitude and longitude must be provided together."
            )
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/signup")
def signup(data: SignupRequest, db: Session = Depends(get_db)):

    email = str(data.email).lower().strip()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    user = User(
        username=data.username.strip(),
        email=email,
        hashed_password=hash_password(data.password),
        city=data.city.strip(),
        address=data.address,
        latitude=data.latitude,
        longitude=data.longitude,
        diet=data.diet,
        allergens=data.allergens,
        budget=data.budget
    )

    db.add(user)
    db.flush()
    token = create_auth_session(db, user)
    db.commit()
    db.refresh(user)

    return {
        "message": "Account created successfully.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "city": user.city,
            "address": user.address,
            "latitude": user.latitude,
            "longitude": user.longitude,
            "diet": user.diet
        }
    }


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):

    email = str(data.email).lower().strip()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if (
        user is None
        or user.hashed_password is None
        or not verify_password(data.password, user.hashed_password)
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password."
        )

    token = create_auth_session(db, user)
    db.commit()

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "city": user.city,
            "diet": user.diet
        }
    }
