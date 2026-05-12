"""Flask CRUD API for Netflix movies database."""

import os
import math
from datetime import datetime
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import DuplicateKeyError, PyMongoError
from flask import Flask, request, jsonify, send_from_directory
from dotenv import load_dotenv

from database import get_collection, initialize_db

load_dotenv()

app = Flask(__name__)


@app.before_request
def initialize():
    """Initialize database on first request."""
    initialize_db()


def ensure_list(value):
    """Convert value to list if it's a string, otherwise return as list."""
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        return [g.strip() for g in value.split(",") if g.strip()]
    return []


def serialize_movie(movie):
    """Convert MongoDB document to JSON-serializable format."""
    if movie is None:
        return None
    return {
        "id": str(movie.get("_id", "")),
        "title": movie.get("title", ""),
        "year": movie.get("year"),
        "certificate": movie.get("certificate", ""),
        "duration": movie.get("duration", ""),
        "genre": ensure_list(movie.get("genre", [])),
        "rating": movie.get("rating"),
        "description": movie.get("description", ""),
        "stars": ensure_list(movie.get("stars", [])),
        "votes": movie.get("votes")
    }


def parse_movie_payload(payload):
    """Parse and validate movie data from request payload."""
    required = [
        "title", "year", "certificate", "duration", 
        "genre", "rating", "description", "stars", "votes"
    ]
    
    for field in required:
        if field not in payload:
            raise ValueError(f"Campo requerido: {field}")
        
        # Allow empty arrays for genre and stars
        if field in ["genre", "stars"] and isinstance(payload[field], list):
            if not payload[field]:
                raise ValueError(f"Campo requerido: {field} (debe tener al menos un elemento)")
        else:
            if not str(payload[field]).strip():
                raise ValueError(f"Campo requerido: {field}")
    
    try:
        movie = {
            "title": str(payload["title"]).strip(),
            "year": int(payload["year"]),
            "certificate": str(payload["certificate"]).strip(),
            "duration": str(payload["duration"]).strip(),
            "genre": ensure_list(payload["genre"]),
            "rating": float(payload["rating"]),
            "description": str(payload["description"]).strip(),
            "stars": ensure_list(payload["stars"]),
            "votes": int(payload["votes"]),
            "imported_at": datetime.utcnow()
        }
    except (ValueError, TypeError) as e:
        raise ValueError(f"Tipos inválidos: {e}")
    
    if not (1900 <= movie["year"] <= 2100):
        raise ValueError("El año debe estar entre 1900 y 2100")
    if not (0 <= movie["rating"] <= 10):
        raise ValueError("El rating debe estar entre 0 y 10")
    if not movie["duration"]:
        raise ValueError("La duración no puede estar vacía")
    if not movie["genre"]:
        raise ValueError("Debe haber al menos un género")
    if not movie["stars"]:
        raise ValueError("Debe haber al menos un actor")
    
    return movie


@app.get("/")
def index():
    """Serve frontend HTML."""
    return send_from_directory("../frontend", "index.html")


@app.get("/<path:filename>")
def serve_frontend(filename):
    """Serve frontend static files."""
    return send_from_directory("../frontend", filename)


@app.get("/peliculas")
def obtener_peliculas():
    """Get paginated list of movies with optional filters."""
    try:
        page = max(1, request.args.get("page", default=1, type=int))
        limit = max(1, min(request.args.get("limit", default=50, type=int), 100))
        query = {}
        
        title = request.args.get("title", "").strip()
        if title:
            query["title"] = {"$regex": title, "$options": "i"}
        
        genre = request.args.get("genre", "").strip()
        if genre:
            query["genre"] = {"$in": [genre]}
        
        rating = request.args.get("minRating", type=float)
        if rating is not None:
            query["rating"] = {"$gte": rating}
        
        collection = get_collection()
        total = collection.count_documents(query)
        total_pages = math.ceil(total / limit) if total > 0 else 1
        skip = (page - 1) * limit
        movies = list(collection.find(query).sort("_id", -1).skip(skip).limit(limit))
        
        return jsonify({
            "success": True,
            "data": [serialize_movie(m) for m in movies],
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages
        })
    except PyMongoError as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.get("/generos")
def obtener_generos():
    """Get unique genres from database."""
    try:
        collection = get_collection()
        movies = collection.find({}, {"genre": 1})
        genres_set = set()
        
        for m in movies:
            if "genre" in m and m["genre"]:
                genre_list = ensure_list(m["genre"])
                genres_set.update(genre_list)
        
        return jsonify({"success": True, "data": sorted(list(genres_set))})
    except PyMongoError as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.post("/peliculas")
def crear_pelicula():
    """Create a new movie."""
    payload = request.get_json(silent=True) or {}
    
    try:
        movie = parse_movie_payload(payload)
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    
    try:
        collection = get_collection()
        result = collection.insert_one(movie)
        movie["_id"] = result.inserted_id
        return jsonify({
            "success": True,
            "message": "Película agregada correctamente.",
            "movie": serialize_movie(movie)
        }), 201
    except DuplicateKeyError:
        return jsonify({"success": False, "error": "Ya existe una película con ese título y año."}), 409
    except PyMongoError as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.put("/peliculas/<movie_id>")
def actualizar_pelicula(movie_id):
    """Update an existing movie."""
    payload = request.get_json(silent=True) or {}
    
    try:
        object_id = ObjectId(movie_id)
    except InvalidId:
        return jsonify({"success": False, "error": "ID inválido."}), 400
    
    if not payload:
        return jsonify({"success": False, "error": "Sin datos para actualizar."}), 400
    
    movie_data = {}
    
    for field in ["title", "year", "certificate", "duration", "genre", "rating", "description", "stars", "votes"]:
        if field not in payload:
            continue
        
        if field == "year":
            try:
                movie_data[field] = int(payload[field])
            except:
                return jsonify({"success": False, "error": f"Campo {field} inválido."}), 400
        elif field == "votes":
            try:
                movie_data[field] = int(payload[field])
            except:
                return jsonify({"success": False, "error": f"Campo {field} inválido."}), 400
        elif field == "rating":
            try:
                val = float(payload[field])
                if not (0 <= val <= 10):
                    raise ValueError()
                movie_data[field] = val
            except:
                return jsonify({"success": False, "error": f"Campo {field} inválido."}), 400
        elif field in ["genre", "stars"]:
            movie_data[field] = ensure_list(payload[field])
        else:
            movie_data[field] = str(payload[field]).strip()
    
    if not movie_data:
        return jsonify({"success": False, "error": "Sin campos válidos."}), 400
    
    try:
        collection = get_collection()
        result = collection.update_one({"_id": object_id}, {"$set": movie_data})
        
        if result.matched_count == 0:
            return jsonify({"success": False, "error": "Película no encontrada."}), 404
        
        updated = collection.find_one({"_id": object_id})
        return jsonify({
            "success": True,
            "message": "Película actualizada correctamente.",
            "movie": serialize_movie(updated)
        })
    except DuplicateKeyError:
        return jsonify({"success": False, "error": "Película duplicada."}), 409
    except PyMongoError as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.delete("/peliculas/<movie_id>")
def eliminar_pelicula(movie_id):
    """Delete a movie."""
    try:
        object_id = ObjectId(movie_id)
    except InvalidId:
        return jsonify({"success": False, "error": "ID inválido."}), 400
    
    try:
        collection = get_collection()
        result = collection.delete_one({"_id": object_id})
        
        if result.deleted_count == 0:
            return jsonify({"success": False, "error": "Película no encontrada."}), 404
        
        return jsonify({"success": True, "message": "Película eliminada correctamente."})
    except PyMongoError as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.errorhandler(404)
def not_found(_):
    """Handle 404 errors."""
    return jsonify({"success": False, "error": "Ruta no encontrada."}), 404


@app.errorhandler(500)
def internal_error(_):
    """Handle 500 errors."""
    return jsonify({"success": False, "error": "Error interno del servidor."}), 500


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
