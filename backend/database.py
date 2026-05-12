import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import PyMongoError

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
DB_NAME = os.getenv("DB_NAME", "gestion_netflix")
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "peliculas")

_client = None


def get_client():
    global _client
    if _client is None:
        _client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    return _client


def get_database():
    return get_client()[DB_NAME]


def get_collection():
    collection = get_database()[COLLECTION_NAME]
    collection.create_index([("title", 1), ("year", 1)], unique=True)
    return collection


def ensure_indexes():
    return get_collection()


def initialize_db():
    """Initialize database by ensuring indexes are created."""
    get_collection()


def check_connection():
    try:
        get_client().admin.command("ping")
        return True, "Conexión con MongoDB establecida correctamente."
    except PyMongoError as exc:
        return False, str(exc)
