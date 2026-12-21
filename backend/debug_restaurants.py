from app.database import SessionLocal
from app.models.restaurant import Restaurant
from app.models.dish import Dish

db = SessionLocal()

try:
    print("Cities:")
    print(db.query(Restaurant.city).distinct().all())

    print("\nFirst 5 restaurants:")
    for r in db.query(Restaurant).limit(5).all():
        print(r.id, r.name, r.city)

    print("\nTotal dishes:", db.query(Dish).count())

finally:
    db.close()