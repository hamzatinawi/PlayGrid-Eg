import logging

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

logger = logging.getLogger("playgrid.database")

connect_args = {"check_same_thread": False} if settings.is_sqlite else {}
engine_kwargs = {"connect_args": connect_args, "pool_pre_ping": True}
if not settings.is_sqlite:
    # Cloud Postgres (Render/Neon/Railway) recycles idle connections aggressively.
    engine_kwargs.update({"pool_size": 5, "max_overflow": 5, "pool_recycle": 280})

engine = create_engine(settings.DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Yield a scoped SQLAlchemy session and close it after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _column_default_sql(column) -> str:
    """Return a portable DEFAULT clause for an additive column migration."""
    default = getattr(column.default, "arg", None) if column.default is not None else None
    if default is None or callable(default):
        return ""
    if isinstance(default, bool):
        return f" DEFAULT {'1' if default else '0'}" if settings.is_sqlite else f" DEFAULT {'TRUE' if default else 'FALSE'}"
    if isinstance(default, (int, float)):
        return f" DEFAULT {default}"
    escaped = str(default).replace("'", "''")
    return f" DEFAULT '{escaped}'"


def ensure_additive_columns(bind=None) -> list[str]:
    """Lightweight, idempotent schema evolution.

    ``create_all`` creates missing *tables* but never alters existing ones. For a
    graduation-project deployment we only ever add nullable/defaulted columns, so we
    detect them and issue ``ALTER TABLE ... ADD COLUMN`` — safe on SQLite and Postgres.
    """
    bind = bind or engine
    added: list[str] = []
    inspector = inspect(bind)
    existing_tables = set(inspector.get_table_names())
    with bind.begin() as conn:
        for table in Base.metadata.sorted_tables:
            if table.name not in existing_tables:
                continue
            present = {c["name"] for c in inspector.get_columns(table.name)}
            for column in table.columns:
                if column.name in present:
                    continue
                col_type = column.type.compile(dialect=bind.dialect)
                ddl = f'ALTER TABLE {table.name} ADD COLUMN {column.name} {col_type}{_column_default_sql(column)}'
                conn.execute(text(ddl))
                added.append(f"{table.name}.{column.name}")
    if added:
        logger.info("Schema evolved: added columns %s", ", ".join(added))
    return added


def init_db(bind=None):
    """Import all domain models, create missing tables, and add missing columns."""
    import app.models  # noqa: F401

    bind = bind or engine
    Base.metadata.create_all(bind=bind)
    ensure_additive_columns(bind)
