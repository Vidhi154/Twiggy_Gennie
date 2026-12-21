
from fastapi import APIRouter, Depends

from app.core.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("/me")
def get_my_profile(user: User = Depends(get_current_user)):
    return {
        "city": user.city,
        "address": user.address,
        "diet": user.diet,
        "allergens": user.allergens or [],
        "budget": user.budget
    }
