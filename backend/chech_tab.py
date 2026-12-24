from sqlalchemy import text
from app.database import engine

tables = [
    "restaurants",
    "dishes",
    "users",
    "orders",
    "order_confirmations",
    "carts",
    "cart_items",
    "auth_sessions",
]

with engine.connect() as conn:
    for table in tables:
        count = conn.execute(
            text(f'SELECT COUNT(*) FROM "{table}"')
        ).scalar()

        print(f"{table}: {count}")