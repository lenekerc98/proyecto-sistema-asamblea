import sys
import os
from sqlalchemy import create_all, text
from app.database.session import engine, Base
from app.database.models import ParametrosAsamblea

def fix_schema():
    print("Checking database schema for 'parametros_asamblea'...")
    try:
        with engine.connect() as conn:
            # Check existing columns
            result = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='parametros_asamblea'"))
            existing_columns = [row[0] for row in result]
            
            missing_columns = {
                "permitir_registro_publico": "ALTER TABLE parametros_asamblea ADD COLUMN permitir_registro_publico BOOLEAN DEFAULT TRUE",
                "quorum_final_calculado": "ALTER TABLE parametros_asamblea ADD COLUMN quorum_final_calculado FLOAT",
                "tipo_votacion_permitida": "ALTER TABLE parametros_asamblea ADD COLUMN tipo_votacion_permitida VARCHAR(20) DEFAULT 'hibrido'"
            }
            
            for col, sql in missing_columns.items():
                if col not in existing_columns:
                    print(f"Adding missing column: {col}")
                    conn.execute(text(sql))
                    conn.commit()
                else:
                    print(f"Column {col} already exists.")
            
            print("Schema update completed successfully.")
    except Exception as e:
        print(f"Error updating schema: {e}")
        sys.exit(1)

if __name__ == "__main__":
    fix_schema()
