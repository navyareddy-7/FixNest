import os
import sys
from dotenv import load_dotenv

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, text

load_dotenv()
db_url = os.getenv("DATABASE_URL")
engine = create_engine(db_url)

with engine.connect() as conn:
    print("Adding push_token_updated_at to users table...")
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN push_token_updated_at TIMESTAMP WITH TIME ZONE;"))
        conn.commit()
    except Exception as e:
        print(f"push_token_updated_at may exist: {e}")
        conn.rollback()

print("Done!")
