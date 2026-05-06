from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    print("Error: DATABASE_URL no configurada en el entorno.")
    exit(1)

engine = create_engine(DATABASE_URL)

def migrate():
    print(f"Conectando a {DATABASE_URL}...")
    with engine.connect() as conn:
        print("Añadiendo columnas de plantillas de email a parametros_asamblea...")
        
        # PostgreSQL syntax for adding columns if they don't exist
        try:
            conn.execute(text("ALTER TABLE parametros_asamblea ADD COLUMN IF NOT EXISTS asunto_inicio_asamblea TEXT DEFAULT 'La Asamblea ha Iniciado';"))
            conn.execute(text("ALTER TABLE parametros_asamblea ADD COLUMN IF NOT EXISTS cuerpo_inicio_asamblea TEXT;"))
            conn.commit()
            print("Migración completada exitosamente.")
        except Exception as e:
            print(f"Error durante la migración: {e}")

if __name__ == "__main__":
    migrate()
