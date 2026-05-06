
from sqlalchemy import text
from app.database.session import engine
from datetime import datetime, timedelta

def check_recent_activity():
    with engine.connect() as conn:
        print("--- Ultimos 5 Logs ---")
        res = conn.execute(text("SELECT id, fecha, nivel, accion, mensaje, usuario_id FROM logs ORDER BY fecha DESC LIMIT 5"))
        for row in res:
            print(row)
            
        print("\n--- Conteo Online (Ultimos 10 min) ---")
        hace_10_min = datetime.utcnow() - timedelta(minutes=10)
        # Verify timestamps in DB
        res = conn.execute(text("SELECT MAX(fecha) FROM logs"))
        max_fecha = res.fetchone()[0]
        print(f"Server UTC now: {datetime.utcnow()}")
        print(f"Max log fecha: {max_fecha}")
        
        res = conn.execute(text("SELECT COUNT(DISTINCT usuario_id) FROM logs WHERE fecha >= :t AND usuario_id IS NOT NULL"), {"t": hace_10_min})
        count = res.fetchone()[0]
        print(f"Usuarios online (UTC calculation): {count}")

if __name__ == "__main__":
    check_recent_activity()
