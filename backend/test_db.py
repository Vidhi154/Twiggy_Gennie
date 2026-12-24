from sqlalchemy import text
from app.database import engine

print("Database type:", engine.dialect.name)

try:
    with engine.connect() as conn:
        result = conn.execute(text("SELECT version()"))
        print("Database connected successfully!")
        print(result.scalar())

except Exception as e:
    print("Database connection failed:")
    print(e)