from functools import lru_cache
import math
import os
import json
import re
from pathlib import Path
from urllib.parse import quote_plus
from urllib.request import Request, urlopen


def _load_local_env():
    env_path = Path(__file__).resolve().parents[2] / ".env"
    if not env_path.exists():
        return

    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue

            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
    except Exception:
        # If the env file cannot be read, we keep falling back to runtime env vars.
        pass


_load_local_env()
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()

DEFAULT_PROPERTIES = [
    {
        "title": "Departamento 2 ambientes",
        "location": "Palermo, CABA",
        "latitude": -34.5854,
        "longitude": -58.4253,
        "price": 550000,
        "type": "Departamento",
        "rooms": 2,
        "bathrooms": 1,
        "area": 45,
        "description": "Hermoso departamento luminoso, ideal para parejas o personas que buscan vivir cerca de todo.",
    },
    {
        "title": "Casa familiar con patio",
        "location": "Vaqueros, Salta",
        "latitude": -24.7356,
        "longitude": -65.4092,
        "price": 750000,
        "type": "Casa",
        "rooms": 4,
        "bathrooms": 2,
        "area": 140,
        "description": "Casa amplia con patio, galería y espacios verdes. Perfecta para familia o alquiler temporal.",
    },
    {
        "title": "Monoambiente céntrico",
        "location": "Salta Capital",
        "latitude": -24.7829,
        "longitude": -65.4117,
        "price": 320000,
        "type": "Departamento",
        "rooms": 1,
        "bathrooms": 1,
        "area": 28,
        "description": "Monoambiente práctico y bien ubicado, con acceso rápido a transporte y comercios.",
    },
]


LOCATION_COORDINATES = {
    "palermo, caba": (-34.5854, -58.4253),
    "palermo": (-34.5854, -58.4253),
    "caba": (-34.6037, -58.3816),
    "buenos aires": (-34.6037, -58.3816),
    "vaqueros, salta": (-24.7356, -65.4092),
    "vaqueros": (-24.7356, -65.4092),
    "salta capital": (-24.7829, -65.4117),
    "salta": (-24.7829, -65.4117),
    "san lorenzo, salta": (-24.7856, -65.4925),
    "san lorenzo": (-24.7856, -65.4925),
    "cerrillos, salta": (-24.906, -65.491),
    "cerrillos": (-24.906, -65.491),
    "la caldera, salta": (-24.6113, -65.3888),
    "la caldera": (-24.6113, -65.3888),
    "jujuy": (-24.1858, -65.2995),
    "tucuman": (-26.8083, -65.2176),
    "cordoba": (-31.4201, -64.1888),
}


def resolve_coordinates(location: str):
    normalized = location.strip().lower()
    for key, coords in sorted(LOCATION_COORDINATES.items(), key=lambda item: len(item[0]), reverse=True):
        if key in normalized:
            return coords

    for candidate in build_location_candidates(location):
        candidate_normalized = candidate.strip().lower()
        for key, coords in sorted(LOCATION_COORDINATES.items(), key=lambda item: len(item[0]), reverse=True):
            if key in candidate_normalized:
                return coords

    coordinates = geocode_location(location)
    if coordinates:
        return coordinates

    return resolve_city_level_coordinates(location)


def build_location_candidates(location: str):
    cleaned = " ".join((location or "").split())
    if not cleaned:
        return []

    candidates = []

    def add_candidate(value: str):
        value = " ".join(value.split()).strip(" ,")
        if value and value not in candidates:
            candidates.append(value)

    add_candidate(cleaned)

    parts = [part.strip() for part in cleaned.split(",") if part.strip()]
    has_street_number = bool(re.search(r"\d", cleaned))

    if len(parts) >= 2:
        street = parts[0]
        remainder = parts[1:]

        # Prefer street + city/province combinations before dropping to a broad
        # city-only search. That keeps numbered addresses from falling back to a
        # generic center point when the geocoder cannot resolve the full string.
        if has_street_number:
            if len(remainder) >= 1:
                add_candidate(f"calle {street}, {remainder[-1]}, Argentina")
                add_candidate(f"calle {street}, {remainder[-1]}, Salta, Argentina")
                add_candidate(f"{street}, {remainder[-1]}, Argentina")
            if len(remainder) >= 2:
                add_candidate(f"calle {street}, {remainder[-2]}, {remainder[-1]}, Argentina")
                add_candidate(f"calle {street}, {remainder[-2]}, Salta, Argentina")
                add_candidate(f"{street}, {remainder[-2]}, {remainder[-1]}, Argentina")
            add_candidate(f"{street}, Argentina")
            add_candidate(f"calle {street}, Argentina")

        if len(parts) > 1 and not has_street_number:
            for index in range(1, len(parts)):
                add_candidate(", ".join(parts[index:]))

            add_candidate(" ".join(parts))

    if len(parts) >= 4:
        street = parts[0]
        neighborhood = parts[1]
        city = parts[-2]
        province = parts[-1]

        if city and province and city.strip().lower() == province.strip().lower():
            add_candidate(f"{street}, {neighborhood}, {city}, Argentina")
            add_candidate(f"{street}, {neighborhood}, {city} Capital, Argentina")
            add_candidate(f"{street}, {city}, Argentina")
            add_candidate(f"{neighborhood}, {city}, Argentina")

    # Try a slightly broader query when the address contains unit/floor noise.
    stripped = re.sub(
        r"\b(piso|dpto|dto|depto|departamento|oficina|local|edificio|torre|uf|unidad)\b.*$",
        "",
        cleaned,
        flags=re.IGNORECASE,
    ).strip(" ,")
    add_candidate(stripped)

    if "argentina" not in cleaned.lower():
        add_candidate(f"{cleaned}, Argentina")
        if stripped and stripped != cleaned:
            add_candidate(f"{stripped}, Argentina")

    return candidates


def resolve_city_level_coordinates(location: str):
    cleaned = " ".join((location or "").split())
    if not cleaned:
        return None

    # If the address has a street number, prefer a real geocode result instead
    # of falling back to the city center.
    if re.search(r"\d", cleaned):
        return None

    normalized = cleaned.lower()
    if "salta" in normalized and ("capital" in normalized or normalized.count("salta") >= 2):
        return LOCATION_COORDINATES.get("salta capital")

    if "vaqueros" in normalized and "salta" in normalized:
        return LOCATION_COORDINATES.get("vaqueros, salta")

    if "palermo" in normalized and ("caba" in normalized or "capital federal" in normalized):
        return LOCATION_COORDINATES.get("palermo, caba")

    return None


def should_refresh_coordinates(location: str, latitude, longitude) -> bool:
    cleaned = " ".join((location or "").split())
    if not cleaned or latitude is None or longitude is None:
        return False

    if not re.search(r"\d", cleaned):
        return False

    current = (round(float(latitude), 4), round(float(longitude), 4))
    generic_coordinates = {
        (round(coords[0], 4), round(coords[1], 4))
        for coords in LOCATION_COORDINATES.values()
    }
    if current in generic_coordinates:
        return True

    resolved = geocode_location(cleaned)
    if not resolved:
        return False

    resolved_current = (round(float(resolved[0]), 4), round(float(resolved[1]), 4))
    if current == resolved_current:
        return False

    return haversine_distance_km(current, resolved_current) > 0.5


def haversine_distance_km(a, b):
    if not a or not b:
        return float("inf")

    def to_rad(value):
        return float(value) * math.pi / 180.0

    earth_radius_km = 6371.0
    delta_lat = to_rad(float(b[0]) - float(a[0]))
    delta_lon = to_rad(float(b[1]) - float(a[1]))
    lat1 = to_rad(float(a[0]))
    lat2 = to_rad(float(b[0]))

    haversine = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2) * math.sin(delta_lon / 2) ** 2
    )

    return 2 * earth_radius_km * math.asin(math.sqrt(haversine))


@lru_cache(maxsize=256)
def geocode_location(location: str):
    for query in build_location_candidates(location):
        coordinates = geocode_query(query)
        if coordinates:
            return coordinates
    return None


@lru_cache(maxsize=512)
def geocode_query(query: str):
    query = (query or "").strip()
    if not query:
        return None

    if GOOGLE_MAPS_API_KEY:
        coordinates = geocode_with_google(query)
        if coordinates:
            return coordinates

    url = (
        "https://nominatim.openstreetmap.org/search"
        f"?format=jsonv2&limit=1&countrycodes=ar&q={quote_plus(query)}"
    )
    request = Request(
        url,
        headers={
            "User-Agent": "InmogoApp/1.0 (rental-app)",
            "Accept": "application/json",
        },
    )

    try:
        with urlopen(request, timeout=6) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except Exception:
        return None

    if not payload:
        return None

    candidate = payload[0]
    lat = candidate.get("lat")
    lon = candidate.get("lon")
    if lat is None or lon is None:
        return None

    try:
        return float(lat), float(lon)
    except (TypeError, ValueError):
        return None


def geocode_with_google(query: str):
    url = (
        "https://maps.googleapis.com/maps/api/geocode/json"
        f"?address={quote_plus(query)}&components=country:AR&language=es&key={quote_plus(GOOGLE_MAPS_API_KEY)}"
    )
    request = Request(
        url,
        headers={
            "Accept": "application/json",
        },
    )

    try:
        with urlopen(request, timeout=6) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except Exception:
        return None

    if payload.get("status") != "OK":
        return None

    candidates = payload.get("results") or []
    if not candidates:
        return None

    location = ((candidates[0] or {}).get("geometry") or {}).get("location") or {}
    lat = location.get("lat")
    lng = location.get("lng")
    if lat is None or lng is None:
        return None

    try:
        return float(lat), float(lng)
    except (TypeError, ValueError):
        return None
