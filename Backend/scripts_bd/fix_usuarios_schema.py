
from sqlalchemy import text
from app.database.session import engine

def fix_usuarios_columns():
    log_file = "fix_usuarios_results.txt"
    with open(log_file, "w") as log:
        def log_print(msg):
            print(msg)
            log.write(msg + "\n")

        with engine.connect() as conn:
            log_print("Verificando columnas de la tabla 'usuarios'...")
            
            try:
                # Check if firma_email exists
                res = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='usuarios' AND column_name='firma_email'"))
                if not res.fetchone():
                    log_print("Agregando columna 'firma_email'...")
                    conn.execute(text("ALTER TABLE usuarios ADD COLUMN firma_email TEXT"))
                    conn.commit()
                    log_print("Columna 'firma_email' agregada.")
                else:
                    log_print("La columna 'firma_email' ya existe.")

                # Check if preferencias exists
                res = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='usuarios' AND column_name='preferencias'"))
                if not res.fetchone():
                    log_print("Agregando columna 'preferencias'...")
                    conn.execute(text("ALTER TABLE usuarios ADD COLUMN preferencias JSON DEFAULT '{}'"))
                    conn.commit()
                    log_print("Columna 'preferencias' agregada.")
                else:
                    log_print("La columna 'preferencias' ya existe.")
                    
                log_print("Sincronización de esquema completada.")
            except Exception as e:
                log_print(f"Error al actualizar el esquema: {e}")

if __name__ == "__main__":
    fix_usuarios_columns()
