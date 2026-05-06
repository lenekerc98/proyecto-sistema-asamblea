import sqlite3
import os

# Determinar la ruta de la base de datos (basado en lo que vi en session.py o .env)
# Por lo que vi en logs anteriores, es sqlite.
DB_PATH = "asamblea.db" 

if not os.path.exists(DB_PATH):
    # Si no está en la raíz, buscar en Backend
    DB_PATH = "Backend/asamblea.db"

def migrate():
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Añadir columna nombre_empresa si no existe
        cursor.execute("ALTER TABLE parametros_asamblea ADD COLUMN nombre_empresa VARCHAR(200) DEFAULT 'LANDUNI S.A.';")
        
        conn.commit()
        conn.close()
        print("Migración completada: Columna 'nombre_empresa' añadida a 'parametros_asamblea'.")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower():
            print("La columna 'nombre_empresa' ya existe.")
        else:
            print(f"Error en la migración: {e}")
    except Exception as e:
        print(f"Error inesperado: {e}")

if __name__ == "__main__":
    migrate()
