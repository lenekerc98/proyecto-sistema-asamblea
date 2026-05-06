import sys
import os

# Añadir el directorio raíz al path para importar el paquete app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sqlalchemy import text
from app.database.session import engine_prod, engine_test

def migrate_engine(engine, name):
    print(f"Iniciando migración en: {name}")
    try:
        with engine.connect() as conn:
            # PostgreSQL syntax: ALTER TABLE ... ADD COLUMN ...
            conn.execute(text("ALTER TABLE parametros_asamblea ADD COLUMN IF NOT EXISTS nombre_empresa VARCHAR(200) DEFAULT 'LANDUNI S.A.';"))
            conn.commit()
            print(f"Éxito: Columna 'nombre_empresa' verificada/añadida en {name}.")
    except Exception as e:
        print(f"Error migrando {name}: {e}")

if __name__ == "__main__":
    migrate_engine(engine_prod, "BASE DE PRODUCCIÓN")
    if engine_test and engine_test.url != engine_prod.url:
        migrate_engine(engine_test, "BASE DE PRUEBA")
