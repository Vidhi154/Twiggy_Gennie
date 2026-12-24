from sqlalchemy import inspect
from app.database import engine

inspector = inspect(engine)

print("Database:", engine.dialect.name)
print("\nTables in Neon:")

for table in inspector.get_table_names():
    print("-", table)