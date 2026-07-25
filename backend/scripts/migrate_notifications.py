import os
import sys
from dotenv import load_dotenv

# Add the parent directory to sys.path so we can import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, text

load_dotenv()
db_url = os.getenv("DATABASE_URL")
if not db_url:
    print("No DATABASE_URL")
    sys.exit(1)

engine = create_engine(db_url)

with engine.connect() as conn:
    print("Dropping notifications table...")
    conn.execute(text("DROP TABLE IF EXISTS notifications CASCADE;"))
    
    print("Adding columns to users table...")
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN device_type VARCHAR;"))
    except Exception as e:
        print(f"device_type may exist: {e}")
        
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN push_token_updated_at TIMESTAMP WITH TIME ZONE;"))
    except Exception as e:
        print(f"push_token_updated_at may exist: {e}")

    conn.commit()

# Recreate tables
from app.db.session import Base, engine as app_engine
from app.models.notification import Notification
from app.models.user import User

print("Recreating tables...")
Base.metadata.create_all(bind=app_engine)
print("Done!")
