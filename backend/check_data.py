
from sqlalchemy import func
from app.database import SessionLocal
from app.models.restaurant import Restaurant
from app.models.dish import Dish

db = SessionLocal()

try:
    print("Restaurants:", db.query(func.count(Restaurant.id)).scalar())
    print("Dishes:", db.query(func.count(Dish.id)).scalar())

    print("\nChecking restaurant R001:")
    r = db.get(Restaurant, "R001")
    print(r.name if r else "Not found")

    print("\nChecking dish D0001:")
    d = db.get(Dish, "D0001")
    print(d.name if d else "Not found")

finally:
    db.close()
