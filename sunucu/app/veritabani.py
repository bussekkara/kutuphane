from collections.abc import Generator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


class Base(DeclarativeBase):
    pass


def sqlite_yazma_kilidi_uygula(engine: Engine) -> None:
    """Her transaction'ı BEGIN IMMEDIATE ile başlatır: yazma kilidi en başta
    alınır, iki istek aynı anda "kontrol et, sonra yaz" yapamaz."""

    @event.listens_for(engine, "connect")
    def baglaninca(dbapi_baglantisi, _kayit) -> None:
        dbapi_baglantisi.isolation_level = None
        dbapi_baglantisi.execute("PRAGMA foreign_keys=ON")

    @event.listens_for(engine, "begin")
    def baslarken(baglanti) -> None:
        baglanti.exec_driver_sql("BEGIN IMMEDIATE")


engine = create_engine(
    "sqlite:///kutuphane.db", connect_args={"check_same_thread": False}
)
sqlite_yazma_kilidi_uygula(engine)
SessionLocal = sessionmaker(bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
