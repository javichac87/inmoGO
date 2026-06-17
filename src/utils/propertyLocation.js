const LOCATION_COORDINATES = {
  "palermo, caba": { latitude: -34.5854, longitude: -58.4253 },
  palermo: { latitude: -34.5854, longitude: -58.4253 },
  caba: { latitude: -34.6037, longitude: -58.3816 },
  "buenos aires": { latitude: -34.6037, longitude: -58.3816 },
  "vaqueros, salta": { latitude: -24.7356, longitude: -65.4092 },
  vaqueros: { latitude: -24.7356, longitude: -65.4092 },
  "salta capital": { latitude: -24.7829, longitude: -65.4117 },
  salta: { latitude: -24.7829, longitude: -65.4117 },
  "san lorenzo, salta": { latitude: -24.7856, longitude: -65.4925 },
  "san lorenzo": { latitude: -24.7856, longitude: -65.4925 },
  "cerrillos, salta": { latitude: -24.906, longitude: -65.491 },
  cerrillos: { latitude: -24.906, longitude: -65.491 },
  "la caldera, salta": { latitude: -24.6113, longitude: -65.3888 },
  "la caldera": { latitude: -24.6113, longitude: -65.3888 },
  "jujuy": { latitude: -24.1858, longitude: -65.2995 },
  "tucuman": { latitude: -26.8083, longitude: -65.2176 },
  "cordoba": { latitude: -31.4201, longitude: -64.1888 },
};

export function resolvePropertyCoordinates(location) {
  if (!location) return null;
  const normalized = location.trim().toLowerCase();

  const entries = Object.entries(LOCATION_COORDINATES).sort((a, b) => b[0].length - a[0].length);
  for (const [key, coordinates] of entries) {
    if (normalized.includes(key)) {
      return coordinates;
    }
  }

  return null;
}

export function resolveApproximateCoordinates({ city = "", province = "" } = {}) {
  const cityValue = String(city || "").trim();
  const provinceValue = String(province || "").trim();
  const combined = [cityValue, provinceValue].filter(Boolean).join(", ");

  if (!combined) return null;

  return resolvePropertyCoordinates(combined);
}

export function composeLocationLabel({
  street = "",
  number = "",
  city = "",
  province = "",
} = {}) {
  const parts = [];

  const streetLine = [street.trim(), number.trim()].filter(Boolean).join(" ");
  if (streetLine) parts.push(streetLine);
  if (city.trim()) parts.push(city.trim());
  if (province.trim()) parts.push(province.trim());

  return parts.join(", ");
}

export function normalizePropertyType(type) {
  const raw = String(type || "").trim().toLowerCase();

  if (!raw) return "Propiedad";
  if (raw.includes("dept") || raw.includes("dpto") || raw.includes("depar")) return "Departamento";
  if (raw.includes("casa")) return "Casa";
  if (raw.includes("oficin")) return "Oficina";
  if (raw.includes("local")) return "Local";
  if (raw.includes("terren")) return "Terreno";

  return String(type || "").trim();
}

export function matchesPropertyType(propertyType, selectedType) {
  if (!selectedType || selectedType === "Todos") return true;
  return normalizePropertyType(propertyType) === normalizePropertyType(selectedType);
}

export function formatDistance(distanceKm) {
  if (distanceKm == null || Number.isNaN(distanceKm)) {
    return "";
  }

  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }

  return `${distanceKm.toFixed(1)} km`;
}

export function haversineDistanceKm(a, b) {
  if (!a || !b) return null;

  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLat = toRad(b.latitude - a.latitude);
  const deltaLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}
