from typing import Literal
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field , model_validator
from app.core.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/profile", tags=["Profile"])

class ProfileUpdate(BaseModel):
    city: str | None = None
    address: str | None = None

    latitude: float | None = None
    longitude: float | None = None

    diet: Literal["veg", "nonveg", "jain", "eggetarian"] | None = None

    allergens: list[str] | None = None

    budget: float | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_coordinates(self):
        fields = self.model_fields_set

        if ("latitude" in fields) != ("longitude" in fields):
            raise ValueError(
                "Latitude and longitude must be updated together."
            )

        return self



@router.get("/me")
def get_my_profile(user: User = Depends(get_current_user)):
    return {
        "city": user.city,
        "address": user.address,
        "email": user.email,
        "city": user.city,
        "address": user.address,
        "latitude": user.latitude,
        "longitude": user.longitude,
        "diet": user.diet,
        "allergens": user.allergens or [],
        "budget": user.budget
    }



@router.put("/me")
def update_my_profile(
    data: ProfileUpdate,
    user: User = Depends(get_current_user),
    db = Depends(__import__("app.database", fromlist=["get_db"]).get_db)
):
    updates = data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(user, field, value)

    db.commit()
    db.refresh(user)

    return {
        "message": "Profile updated successfully.",
        "profile": {
            "city": user.city,
            "address": user.address,
            "latitude": user.latitude,
            "longitude": user.longitude,
            "diet": user.diet,
            "allergens": user.allergens or [],
            "budget": user.budget
        }
    }
