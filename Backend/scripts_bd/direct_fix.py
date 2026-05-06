
import os
import psycopg2
from dotenv import load_dotenv

def fix_db():
    load_dotenv()
    url = os.getenv("DATABASE_URL")
    print(f"Connecting to {url}")
    try:
        conn = psycopg2.connect(url)
        conn.autocommit = True
        cur = conn.cursor()
        
        # Check and add firma_email
        cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='usuarios' AND column_name='firma_email'")
        if not cur.fetchone():
            print("Adding firma_email")
            cur.execute("ALTER TABLE usuarios ADD COLUMN firma_email TEXT")
        
        # Check and add preferencias
        cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='usuarios' AND column_name='preferencias'")
        if not cur.fetchone():
            print("Adding preferencias")
            cur.execute("ALTER TABLE usuarios ADD COLUMN preferencias JSONB DEFAULT '{}'")
            
        conn.close()
        print("Done")
        with open("migration_done.txt", "w") as f:
            f.write("Migration success")
    except Exception as e:
        print(f"Error: {e}")
        with open("migration_error.txt", "w") as f:
            f.write(str(e))

if __name__ == "__main__":
    fix_db()
