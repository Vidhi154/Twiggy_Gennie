
import math

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.restaurant import Restaurant
from app.models.dish import Dish
from app.guardrails.dietary import validate_dish_for_user
from app.core.auth import get_current_user
from app.models.user import User
router = APIRouter(prefix="/api/restaurants", tags=["Restaurants"])


# Approximate city-centre coordinates, used only when
# the user has not provided their exact coordinates.
CITY_CENTRES = {
    "bengaluru": (12.9716, 77.5946),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "pune": (18.5204, 73.8567),
}


def calculate_distance(lat1, lng1, lat2, lng2):
    """Calculate distance between two coordinates in kilometres."""
    radius = 6371

    lat1, lat2 = math.radians(lat1), math.radians(lat2)
    dlat = lat2 - lat1
    dlng = math.radians(lng2 - lng1)

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2)
        * math.sin(dlng / 2) ** 2
    )

    return 2 * radius * math.asin(math.sqrt(a))


def calculate_eta(restaurant, dish, user_lat, user_lng):
    """
    Estimated ETA = preparation time + estimated travel time.
    Assumes an average delivery speed of 25 km/hour.
    """

    distance = calculate_distance(
        user_lat, user_lng,
        restaurant.lat, restaurant.lng
    )

    travel_minutes = math.ceil((distance / 25) * 60)

    return dish.prep_minutes + travel_minutes



def get_safe_dishes(
    db,
    restaurant_id,
    user,
    diet=None,
    allergens=None
):
    dishes = db.query(Dish).filter(
        Dish.restaurant_id == restaurant_id,
        Dish.is_available == True
    ).all()

    # Always use the authenticated user's saved profile.
    # Explicit request filters must never weaken their restrictions.
    user_diet = (user.diet or "veg").strip().lower()
    user_allergens = user.allergens or []

    profile = type("UserProfile", (), {
        "diet": user_diet,
        "allergens": user_allergens
    })()

    safe_dishes = []

    for dish in dishes:
        validation = validate_dish_for_user(profile, dish)

        if validation["allowed"]:
            safe_dishes.append(dish)

    # Apply additional dietary filters only when supplied.
    if diet:
        requested_diet = diet.strip().lower()

        if requested_diet != user_diet:
            return []

    if allergens:
        from app.guardrails.dietary import normalize_allergen

        requested_allergens = {
            normalize_allergen(a) for a in allergens
        }

        safe_dishes = [
            dish for dish in safe_dishes
            if not requested_allergens.intersection(
                normalize_allergen(a)
                for a in (dish.allergens or [])
            )
        ]

    return safe_dishes



@router.get("")
def search_restaurants(
    city: str = Query(..., min_length=1),
    cuisine: str | None = None,
    min_rating: float = Query(0, ge=0, le=5),
    max_price: float | None = Query(None, gt=0),
    max_eta: int | None = Query(None, gt=0),
    diet: str | None = None,
    allergens: list[str] | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    restaurants = db.query(Restaurant).filter(
        Restaurant.city.ilike(city),
        Restaurant.rating >= min_rating
    ).all()

    if cuisine:
        restaurants = [
            r for r in restaurants
            if cuisine.lower() in r.cuisine.lower()
        ]
    
    if current_user.latitude is not None and current_user.longitude is not None:
        user_coords = (current_user.latitude, current_user.longitude)
    else:
        user_coords = CITY_CENTRES.get(city.lower())

    # city_coords = CITY_CENTRES.get(city.lower())

    results = []

    for restaurant in restaurants:

        safe_dishes = get_safe_dishes(
            db, restaurant.id,current_user, diet, allergens
        )

        if max_price is not None:
            safe_dishes = [
                d for d in safe_dishes
                if d.price <= max_price
            ]

        if not safe_dishes:
            continue

        eta = None

        if user_coords:
            eta = min(
                calculate_eta(
                    restaurant,
                    dish,
                    user_coords[0],
                    user_coords[1]
                )
                for dish in safe_dishes
            )

        if max_eta is not None:
            if eta is None or eta > max_eta:
                continue

        results.append({
            "id": restaurant.id,
            "name": restaurant.name,
            "city": restaurant.city,
            "cuisine": restaurant.cuisine,
            "rating": restaurant.rating,
            "price_band": restaurant.price_band,
            "is_open": restaurant.is_open,
            "safe_dish_count": len(safe_dishes),
            "lowest_dish_price": min(d.price for d in safe_dishes),
            "estimated_eta_minutes": eta
        })

    return {
        "count": len(results),
        "restaurants": results
    }


@router.get("/{restaurant_id}/menu")
def get_restaurant_menu(
    restaurant_id: str,
    diet: str | None = None,
    allergens: list[str] | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    restaurant = db.get(Restaurant, restaurant_id)

    if restaurant is None:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found"
        )

    dishes = get_safe_dishes(
        db, restaurant_id, current_user,diet, allergens
    )

    return {
        "restaurant_id": restaurant.id,
        "restaurant_name": restaurant.name,
        "count": len(dishes),
        "dishes": [
            {
                "id": dish.id,
                "name": dish.name,
                "veg_type": dish.veg_type,
                "jain_friendly": dish.jain_friendly,
                "allergens": dish.allergens,
                "price": dish.price,
                "prep_minutes": dish.prep_minutes,
                "spice_level":dish.spice_level,
                "rating": dish.rating
            }
            for dish in dishes
        ]
    }
