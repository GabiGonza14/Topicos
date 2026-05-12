from pathlib import Path
import re

import pandas as pd
from dotenv import load_dotenv
from pymongo.errors import PyMongoError

from database import ensure_indexes, get_collection

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "dataset" / "netflix_movies.csv"
load_dotenv(BASE_DIR / "backend" / ".env")


def clean_value(value):
    if pd.isna(value):
        return None
    if isinstance(value, str):
        value = value.strip()
        return value if value else None
    return value


def parse_int_value(value):
    value = clean_value(value)
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return int(value)

    match = re.search(r"\d+", str(value))
    return int(match.group()) if match else None


def parse_float_value(value):
    value = clean_value(value)
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)

    match = re.search(r"\d+(?:\.\d+)?", str(value))
    return float(match.group()) if match else None


def parse_genre(value):
    """Parse genre string into array."""
    value = clean_value(value)
    if not value:
        return []
    genres = [g.strip() for g in str(value).split(",") if g.strip()]
    return genres if genres else []


def parse_stars(value):
    """Parse stars string into array."""
    value = clean_value(value)
    if not value:
        return []
    
    # Handle JSON array format like ["Actor1", "Actor2"]
    import json
    if isinstance(value, str) and value.startswith("["):
        try:
            actors = json.loads(value)
            if isinstance(actors, list):
                return [str(a).strip() for a in actors if a]
        except json.JSONDecodeError:
            pass
    
    # Handle comma-separated format
    if isinstance(value, str):
        actors = [a.strip() for a in str(value).split(",") if a.strip()]
        return actors if actors else []
    
    return []


def load_movies_from_csv(csv_path):
    dataframe = pd.read_csv(csv_path)
    dataframe = dataframe.where(pd.notnull(dataframe), None)
    movies = []

    for row in dataframe.to_dict(orient="records"):
        movie = {
            "title": clean_value(row.get("title")),
            "year": parse_int_value(row.get("year")),
            "certificate": clean_value(row.get("certificate")) or "",
            "duration": clean_value(row.get("duration")) or "",
            "genre": parse_genre(row.get("genre")),
            "rating": parse_float_value(row.get("rating")),
            "description": clean_value(row.get("description")) or "",
            "stars": parse_stars(row.get("stars")),
            "votes": parse_int_value(row.get("votes")),
        }
        movies.append(movie)

    return movies


def import_movies():
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"No se encontró el archivo CSV en {DATASET_PATH}")

    collection = ensure_indexes()
    movies = load_movies_from_csv(DATASET_PATH)
    inserted_count = 0
    skipped_count = 0

    for movie in movies:
        if not movie["title"] or movie["year"] is None:
            skipped_count += 1
            continue

        existing = collection.find_one({"title": movie["title"], "year": movie["year"]})
        if existing:
            skipped_count += 1
            continue

        try:
            collection.insert_one(movie)
            inserted_count += 1
        except PyMongoError:
            skipped_count += 1

    return inserted_count, skipped_count


def main():
    try:
        inserted, skipped = import_movies()
        print(f"Importación finalizada. Insertadas: {inserted}. Omitidas: {skipped}.")
    except Exception as exc:
        print(f"Error al importar el dataset: {exc}")


if __name__ == "__main__":
    main()
