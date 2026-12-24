
import json

from sqlalchemy import create_engine, MetaData, select, text
from sqlalchemy.types import JSON
from sqlalchemy.dialects.postgresql import JSONB

from app.database import engine as neon_engine

# Original SQLite database
sqlite_engine = create_engine("sqlite:///./test.db")

tables_to_migrate = ["restaurants", "dishes"]

source_metadata = MetaData()
source_metadata.reflect(
    bind=sqlite_engine,
    only=tables_to_migrate
)

target_metadata = MetaData()
target_metadata.reflect(
    bind=neon_engine,
    only=tables_to_migrate
)

def convert_json_values(row, target_table):
    converted = dict(row)

    for column in target_table.columns:
        value = converted.get(column.name)

        if isinstance(column.type, (JSON, JSONB)):
            if isinstance(value, str):
                try:
                    converted[column.name] = json.loads(value)
                except json.JSONDecodeError:
                    pass

    return converted


try:
    with sqlite_engine.connect() as source_conn:
        with neon_engine.begin() as target_conn:

            # Make sure destination tables are empty.
            for table_name in tables_to_migrate:
                target_table = target_metadata.tables[table_name]

                existing = target_conn.execute(
                    select(target_table).limit(1)
                ).first()

                if existing:
                    raise RuntimeError(
                        f"{table_name} is not empty. "
                        "Migration stopped to avoid duplicates."
                    )

            for table_name in tables_to_migrate:
                source_table = source_metadata.tables[table_name]
                target_table = target_metadata.tables[table_name]

                rows = source_conn.execute(
                    select(source_table)
                ).mappings().all()

                print(f"Migrating {table_name}: {len(rows)} records")

                for start in range(0, len(rows), 500):
                    batch = [
                        convert_json_values(
                            dict(row),
                            target_table
                        )
                        for row in rows[start:start + 500]
                    ]

                    if batch:
                        target_conn.execute(
                            target_table.insert(),
                            batch
                        )

            # Reset PostgreSQL ID sequences.
            # Reset sequences only when the ID column has one.
            # for table_name in tables_to_migrate:
            #     sequence_name = target_conn.execute(
            #         text("""
            #             SELECT pg_get_serial_sequence(
            #                 :table_name,
            #                 'id'
            #             )
            #         """),
            #         {"table_name": table_name}
            #     ).scalar()

            #     if sequence_name:
            #         target_conn.execute(
            #             text("""
            #                 SELECT setval(
            #                     CAST(:sequence_name AS regclass),
            #                     (SELECT MAX(id) FROM
            #                         (SELECT id FROM restaurants
            #                         WHERE :table_name = 'restaurants'
            #                         UNION ALL
            #                         SELECT id FROM dishes
            #                         WHERE :table_name = 'dishes'
            #                         ) AS ids
            #                     ),
            #                     true
            #                 )
            #             """),
            #             {"sequence_name": sequence_name,
            #             "table_name": table_name}
            #         )
                # target_conn.execute(query)

    print("\nMigration completed successfully!")

except Exception as error:
    print("\nMigration failed:", error)
    raise

finally:
    sqlite_engine.dispose()
