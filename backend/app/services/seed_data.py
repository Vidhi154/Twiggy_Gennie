
import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.restaurant import Restaurant
from app.models.dish import Dish


DATA_DIR = Path(__file__).resolve().parents[2] / "data"


def load_json(filename):
    path = DATA_DIR / filename

    with open(path, "r", encoding="utf-8") as file:
        return json.load(file)


def seed_restaurants(db: Session):
    data = load_json("restaurants.json")

    count = 0

    for item in data:
        restaurant = db.get(Restaurant, item["id"])

        if restaurant is None:
            restaurant = Restaurant(id=item["id"])
            db.add(restaurant)

        restaurant.name = item["name"]
        restaurant.city = item["city"]
        restaurant.cuisine = item["cuisine"]
        restaurant.description = item["description"]
        restaurant.lat = item["lat"]
        restaurant.lng = item["lng"]
        restaurant.rating = item["rating"]
        restaurant.open_hours = item["open_hours"]
        restaurant.is_open = item["is_open"]
        restaurant.price_band = item["price_band"]

        count += 1

    db.commit()

    print(f"Imported {count} restaurants")


def seed_dishes(db: Session):
    data = load_json("dishes.json")

    count = 0

    for item in data:
        dish = db.get(Dish, item["id"])

        if dish is None:
            dish = Dish(id=item["id"])
            db.add(dish)

        dish.restaurant_id = item["restaurant_id"]
        dish.name = item["name"]
        dish.veg_type = item["veg_type"]
        dish.jain_friendly = item["jain_friendly"]
        dish.spice_level = item["spice_level"]
        dish.allergens = item["allergens"]
        dish.price = item["price"]
        dish.prep_minutes = item["prep_minutes"]
        dish.rating = item["rating"]
        dish.is_available = True

        count += 1

    db.commit()

    print(f"Imported {count} dishes")


def seed_database():
    db = SessionLocal()

    try:
        seed_restaurants(db)
        seed_dishes(db)

        print("Dataset import completed!")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
