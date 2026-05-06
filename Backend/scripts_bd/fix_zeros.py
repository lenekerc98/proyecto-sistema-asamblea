import os
import sys

# Setup FastAPI config
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.database.session import SessionProd
from app.database import models

def fix_zeros():
    db = SessionProd()
    try:
        print("Modificando Accionistas...")
        accs = db.query(models.Accionista).all()
        for a in accs:
            if a.num_doc and a.num_doc.isdigit() and len(a.num_doc) < 10:
                a.num_doc = a.num_doc.zfill(10)
        
        print("Modificando Representantes...")
        reps = db.query(models.Representante).all()
        for r in reps:
            if r.identificacion and r.identificacion.isdigit() and len(r.identificacion) < 10:
                r.identificacion = r.identificacion.zfill(10)
                
        print("Modificando Personas Relacionadas...")
        rels = db.query(models.PersonaRelacionada).all()
        for rel in rels:
            if rel.num_doc and rel.num_doc.isdigit() and len(rel.num_doc) < 10:
                rel.num_doc = rel.num_doc.zfill(10)
                
        db.commit()
        print("Corrección completada con éxito.")
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    fix_zeros()
