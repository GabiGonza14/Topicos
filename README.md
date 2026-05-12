# CRUD MongoDB Netflix

Proyecto universitario de Base de Datos NoSQL construido con Python, Flask, MongoDB, PyMongo, Pandas, HTML, CSS y JavaScript. Permite importar un dataset CSV de películas de Netflix y administrar la información con un CRUD completo desde una interfaz web sencilla.

## Tecnologías usadas

- Python
- Flask
- MongoDB
- PyMongo
- Pandas
- HTML
- CSS
- JavaScript

## Estructura

```text
crud_mongodb_python/
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── import_dataset.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
├── dataset/
│   └── netflix_movies.csv
├── .gitignore
└── README.md
```

## Requisitos previos

- Python 3.10 o superior
- MongoDB instalado y ejecutándose en `localhost:27017`
- Un navegador web moderno

## Instalación paso a paso

### 1. Clonar o descargar el proyecto

```bash
git clone <url-del-repositorio>
cd crud_mongodb_python
```

### 2. Crear el entorno virtual

En Windows:

```powershell
python -m venv env
```

Activarlo:

```powershell
env\Scripts\activate
```

### 3. Instalar dependencias

```powershell
pip install -r backend/requirements.txt
```

### 4. Configurar variables de entorno

Copia el archivo de ejemplo:

```powershell
copy backend\.env.example backend\.env
```

Contenido esperado:

```env
MONGO_URI=mongodb://localhost:27017/
DB_NAME=gestion_netflix
COLLECTION_NAME=peliculas
```

## Configurar MongoDB

1. Instala MongoDB Community Server.
2. Asegúrate de que el servicio esté activo.
3. Verifica la conexión con la URI `mongodb://localhost:27017/`.

Si usas MongoDB Atlas, cambia `MONGO_URI` por tu cadena de conexión en `backend/.env`.

## Importar el dataset

El CSV se encuentra en `dataset/netflix_movies.csv`.

Ejecuta el importador una sola vez o cada vez que quieras cargar nuevos registros sin duplicar los existentes:

```powershell
python backend/import_dataset.py
```

El script:

- Lee el CSV con Pandas
- Convierte cada fila en un documento de MongoDB
- Evita duplicados usando `title` + `year`

## Ejecutar el backend

```powershell
python backend/app.py
```

La aplicación quedará disponible en:

```text
http://localhost:5000
```

## Abrir el frontend

Abre en el navegador:

```text
http://localhost:5000
```

La interfaz web permite:

- Ver películas cargadas
- Buscar por título
- Filtrar por género
- Filtrar por rating mínimo
- Agregar películas
- Editar películas
- Eliminar películas

## API REST

- `GET /peliculas`
- `GET /peliculas/buscar?title=`
- `GET /peliculas/genero?genre=`
- `GET /peliculas/rating?min=`
- `POST /peliculas`
- `PUT /peliculas/<id>`
- `DELETE /peliculas/<id>`

## Ejemplo de uso de la API

Crear una película:

```json
{
  "title": "Película ejemplo",
  "year": 2024,
  "certificate": "PG-13",
  "duration": "2h 10m",
  "genre": "Drama",
  "rating": 7.8,
  "description": "Descripción de ejemplo.",
  "stars": "Actor Uno, Actor Dos",
  "votes": 1500
}
```

## Validaciones incluidas

- Campos vacíos
- Rating numérico
- Año y votes numéricos
- Manejo de errores de conexión con MongoDB
- Manejo de errores de inserción, actualización y eliminación

## Nota para GitHub

Este proyecto ya está preparado para ser subido a GitHub sin rutas absolutas ni archivos sensibles. El archivo `env/` y el archivo `.env` quedan ignorados por Git, mientras que el dataset CSV sí se conserva dentro del repositorio.
