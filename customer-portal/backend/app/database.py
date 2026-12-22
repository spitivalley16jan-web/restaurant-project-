"""PostgreSQL database engine, session factory, declarative base, and schema sync."""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import settings

engine = create_engine(
    settings.sqlalchemy_database_url,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def sync_schema() -> None:
    """Create new tables and safely add new columns to existing shared PostgreSQL tables."""
    Base.metadata.create_all(bind=engine)

    alter_statements = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS opening_hours VARCHAR(255) NOT NULL DEFAULT '10:00 AM - 10:30 PM Daily'",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_name VARCHAR(120) NOT NULL DEFAULT ''",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_email VARCHAR(255) NOT NULL DEFAULT ''",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS phone VARCHAR(30) NOT NULL DEFAULT ''",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS approval_status VARCHAR(30) NOT NULL DEFAULT 'approved'",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS rejection_reason TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ NULL",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()",
        "ALTER TABLE food_categories ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE",
        "ALTER TABLE food_categories ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()",
        "ALTER TABLE food_categories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()",
        "ALTER TABLE delivery_partners ADD COLUMN IF NOT EXISTS address VARCHAR(255) NOT NULL DEFAULT ''",
    ]

    with engine.begin() as conn:
        for stmt in alter_statements:
            conn.execute(text(stmt))


def get_db():
    """FastAPI dependency that yields a database session and closes it safely."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
