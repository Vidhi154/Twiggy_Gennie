import os
import sqlite3

db_path = os.path.abspath("test.db")

print("Database path:", db_path)
print("File exists:", os.path.exists(db_path))

if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)

    for table in ["restaurants", "dishes"]:
        count = conn.execute(
            f"SELECT COUNT(*) FROM {table}"
        ).fetchone()[0]

        print(f"{table}: {count}")

    conn.close()