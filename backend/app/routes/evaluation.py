
import hashlib
import secrets

from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User


router = APIRouter(
    prefix="/api/eval",
    tags=["Evaluation"]
)


class EvalTokenRequest(BaseModel):
    diet: Literal[
        "veg",
        "jain",
        "eggetarian",
        "nonveg"
    ]

    allergens: list[str] = Field(default_factory=list)

    city: str = Field(min_length=1)

    budget: float = Field(gt=0)


@router.post("/token")
def create_eval_token(
    data: EvalTokenRequest,
    db: Session = Depends(get_db)
):
    # Generate a new random bearer token
    token = secrets.token_urlsafe(32)

    # Store only its SHA-256 hash
    token_hash = hashlib.sha256(
        token.encode()
    ).hexdigest()

    # Every request creates a fresh user
    user = User(
        email=f"eval_{secrets.token_hex(12)}@twiggy.test",
        city=data.city,
        diet=data.diet,
        allergens=data.allergens,
        budget=data.budget,
        api_token_hash=token_hash
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    print("EVAL USER DEBUG")
    print("User ID:", user.id)
    print("Stored hash:", user.api_token_hash[:10])

    check = db.query(User).filter(
        User.api_token_hash == token_hash
    ).first()

    print("Found immediately after commit:", check is not None)
    print("EVAL TOKEN HASH:", hashlib.sha256(token.encode()).hexdigest())
    # return {"token": token}
    return {
        "token": token
    }
