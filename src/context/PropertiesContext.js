import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { properties as seedProperties } from "../data/properties";
import { propertyService } from "../services/propertyService";

export const PropertiesContext = createContext(null);

function sortNewestFirst(list) {
  return [...list].sort((a, b) => {
    const aId = Number(a?.id);
    const bId = Number(b?.id);
    const aNumeric = Number.isFinite(aId);
    const bNumeric = Number.isFinite(bId);

    if (aNumeric && bNumeric) {
      return bId - aId;
    }

    if (aNumeric) return -1;
    if (bNumeric) return 1;

    return String(b?.createdAt || "").localeCompare(String(a?.createdAt || ""));
  });
}

function hasValidCoordinates(property) {
  return (
    property &&
    Number.isFinite(Number(property.latitude)) &&
    Number.isFinite(Number(property.longitude))
  );
}

function haversineDistanceKm(a, b) {
  if (!a || !b) return Number.POSITIVE_INFINITY;

  const toRad = (value) => (Number(value) * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLat = toRad(Number(b.latitude) - Number(a.latitude));
  const deltaLon = toRad(Number(b.longitude) - Number(a.longitude));
  const lat1 = toRad(Number(a.latitude));
  const lat2 = toRad(Number(b.latitude));

  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}

function shouldRefreshCoordinates(property, coordinates) {
  if (!property || !coordinates) return false;
  if (!hasValidCoordinates(property)) return true;

  const current = {
    latitude: Number(property.latitude),
    longitude: Number(property.longitude),
  };
  const next = {
    latitude: Number(coordinates.latitude),
    longitude: Number(coordinates.longitude),
  };

  if (!Number.isFinite(current.latitude) || !Number.isFinite(current.longitude)) {
    return true;
  }

  const distanceKm = haversineDistanceKm(current, next);
  return Number.isFinite(distanceKm) && distanceKm > 0.5;
}

async function hydratePropertyCoordinates(property, { persist = false } = {}) {
  if (!property) {
    return property;
  }

  const location = String(property.location || "").trim();
  const currentCoordinates = hasValidCoordinates(property)
    ? {
        latitude: Number(property.latitude),
        longitude: Number(property.longitude),
      }
    : null;

  if (!location) {
    return currentCoordinates
      ? {
          ...property,
          ...currentCoordinates,
        }
      : property;
  }

  try {
    const coordinates = await propertyService.geocode(location);
    if (!coordinates || !Number.isFinite(Number(coordinates.latitude)) || !Number.isFinite(Number(coordinates.longitude))) {
      return currentCoordinates
        ? {
            ...property,
            ...currentCoordinates,
          }
        : property;
    }

    if (!shouldRefreshCoordinates(property, coordinates)) {
      return {
        ...property,
        ...(currentCoordinates || {
          latitude: Number(coordinates.latitude),
          longitude: Number(coordinates.longitude),
        }),
      };
    }

    const normalized = {
      ...property,
      latitude: Number(coordinates.latitude),
      longitude: Number(coordinates.longitude),
    };

    if (persist && property.id != null) {
      try {
        await propertyService.update(property.id, {
          latitude: normalized.latitude,
          longitude: normalized.longitude,
        });
      } catch {
        // Keep the in-memory fix even if the backend update fails.
      }
    }

    return normalized;
  } catch {
    return property;
  }
}

async function hydratePropertyList(list, options = {}) {
  if (!Array.isArray(list)) {
    return [];
  }

  const hydrated = await Promise.all(
    list.map((property) => hydratePropertyCoordinates(property, options))
  );

  return sortNewestFirst(hydrated);
}

export function PropertiesProvider({ children }) {
  const [properties, setProperties] = useState(() => sortNewestFirst(seedProperties));
  const [messageCounts, setMessageCounts] = useState({});

  useEffect(() => {
    let mounted = true;

    propertyService
      .list()
      .then(async (remoteProperties) => {
        if (mounted && Array.isArray(remoteProperties) && remoteProperties.length > 0) {
          const hydrated = await hydratePropertyList(remoteProperties, { persist: true });
          if (mounted && hydrated.length > 0) {
            setProperties(hydrated);
          }
        }
      })
      .catch(() => {
        // Keep local seed data if the backend is unavailable.
      });

    return () => {
      mounted = false;
    };
  }, []);

  const refreshProperties = useCallback(async () => {
    try {
      const remoteProperties = await propertyService.list();
      const hydrated = await hydratePropertyList(remoteProperties, { persist: true });
      setProperties(hydrated);
    } catch {
      setProperties(sortNewestFirst(seedProperties));
    }
  }, []);

  const refreshMessageCounts = useCallback(async (ownerId) => {
    if (!ownerId) {
      setMessageCounts({});
      return;
    }

    try {
      const counts = await propertyService.ownerMessageCounts(ownerId);
      const normalized = counts.reduce((accumulator, item) => {
        accumulator[String(item.property_id)] = item.message_count;
        return accumulator;
      }, {});
      setMessageCounts(normalized);
    } catch {
      setMessageCounts({});
    }
  }, []);

  const addProperty = useCallback(async (property) => {
    try {
      const created = await propertyService.create(property);
      const normalized = await hydratePropertyCoordinates(created, { persist: true });
      setProperties((current) => sortNewestFirst([normalized, ...current]));
      return normalized;
    } catch {
      const created = {
        id: String(Date.now()),
        createdAt: new Date().toISOString(),
        ...property,
      };
      const normalized = await hydratePropertyCoordinates(created, { persist: false });
      setProperties((current) => sortNewestFirst([normalized, ...current]));
      return normalized;
    }
  }, []);

  const updateProperty = useCallback(
    async (id, updates) => {
      try {
        const updated = await propertyService.update(id, updates);
        const normalized = await hydratePropertyCoordinates(updated, { persist: true });
        setProperties((current) =>
          sortNewestFirst(
            current.map((property) => (String(property.id) === String(id) ? normalized : property))
          )
        );
        return normalized;
      } catch {
        let updatedLocal = null;
        const nextProperties = [];

        // Preserve the existing item while we try to repair coordinates locally.
        for (const property of properties) {
          if (String(property.id) !== String(id)) {
            nextProperties.push(property);
            continue;
          }

          updatedLocal = { ...property, ...updates };
          nextProperties.push(await hydratePropertyCoordinates(updatedLocal, { persist: false }));
        }

        setProperties(sortNewestFirst(nextProperties));
        return updatedLocal;
      }
    },
    [properties]
  );

  const deleteProperty = useCallback(async (id) => {
    try {
      await propertyService.remove(id);
    } catch {
      // fallback local delete
    } finally {
      setProperties((current) =>
        sortNewestFirst(current.filter((property) => String(property.id) !== String(id)))
      );
    }
  }, []);

  const getPropertyById = useCallback(
    (id) => properties.find((property) => String(property.id) === String(id)) || null,
    [properties]
  );

  const value = useMemo(
    () => ({
      properties,
      messageCounts,
      refreshProperties,
      refreshMessageCounts,
      addProperty,
      updateProperty,
      deleteProperty,
      getPropertyById,
    }),
    [
      addProperty,
      deleteProperty,
      getPropertyById,
      messageCounts,
      properties,
      refreshMessageCounts,
      refreshProperties,
      updateProperty,
    ]
  );

  return <PropertiesContext.Provider value={value}>{children}</PropertiesContext.Provider>;
}
