import { api } from "./api";

let googleMapsScriptPromise = null;

function loadGoogleMapsScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps JS API is only available on web."));
  }

  if (window.google?.maps?.Geocoder) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsScriptPromise) {
    return googleMapsScriptPromise;
  }

  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  if (!apiKey) {
    return Promise.reject(new Error("Missing Google Maps API key."));
  }

  googleMapsScriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("google-maps-js-geocoder");
    if (existing && window.google?.maps) {
      resolve(window.google.maps);
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps-js-geocoder";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Maps JS API did not initialize."));
      }
    };
    script.onerror = () => reject(new Error("Unable to load Google Maps JS API."));
    document.head.appendChild(script);
  });

  return googleMapsScriptPromise;
}

async function geocodeWithGoogleJs(location) {
  if (typeof window === "undefined") {
    return null;
  }

  const maps = await loadGoogleMapsScript();
  const geocoder = new maps.Geocoder();

  return new Promise((resolve) => {
    geocoder.geocode(
      {
        address: location,
        region: "ar",
      },
      (results, status) => {
        if (status !== "OK" || !results?.length) {
          resolve(null);
          return;
        }

        const geometry = results[0]?.geometry?.location;
        if (!geometry) {
          resolve(null);
          return;
        }

        resolve({
          latitude: typeof geometry.lat === "function" ? geometry.lat() : geometry.lat,
          longitude: typeof geometry.lng === "function" ? geometry.lng() : geometry.lng,
        });
      }
    );
  });
}

async function geocodeWithBackend(location) {
  try {
    const coordinates = await api.get(`/geocoding/resolve?location=${encodeURIComponent(location)}`);
    if (coordinates?.latitude != null && coordinates?.longitude != null) {
      return coordinates;
    }
  } catch {
    // fall back to null
  }

  return null;
}

async function resolveCoordinates(location) {
  const cleaned = String(location || "").trim();
  if (!cleaned) return null;

  if (typeof window !== "undefined") {
    try {
      const googleCoordinates = await geocodeWithGoogleJs(cleaned);
      if (googleCoordinates?.latitude != null && googleCoordinates?.longitude != null) {
        return googleCoordinates;
      }
    } catch {
      // fall back to backend
    }
  }

  return geocodeWithBackend(cleaned);
}

export const propertyService = {
  async list() {
    return api.get("/properties");
  },
  async detail(id) {
    return api.get(`/properties/${id}`);
  },
  async create(payload) {
    return api.post("/properties", payload);
  },
  async update(id, payload) {
    return api.put(`/properties/${id}`, payload);
  },
  async remove(id) {
    return api.delete(`/properties/${id}`);
  },
  async uploadImage(propertyId, url) {
    return api.post("/properties/images", {
      property_id: propertyId,
      url,
    });
  },
  async ownerMessageCounts(ownerId) {
    return api.get(`/owners/${ownerId}/property-message-counts`);
  },
  async geocode(location) {
    return resolveCoordinates(location);
  },
  async recordView(propertyId, viewerId) {
    return api.post(`/properties/${propertyId}/views`, { viewer_id: viewerId });
  },
  async requestVisit(propertyId, tenantId) {
    return api.post(`/properties/${propertyId}/visit-requests`, { tenant_id: tenantId });
  },
  async propertyStats(propertyId) {
    return api.get(`/properties/${propertyId}/stats`);
  },
  async ownerPropertyStats(ownerId) {
    return api.get(`/owners/${ownerId}/property-stats`);
  },
  async userNotifications(userId) {
    return api.get(`/users/${userId}/notifications`);
  },
  async userNotificationCount(userId) {
    return api.get(`/users/${userId}/notifications/count`);
  },
  async userVisitRequests(userId) {
    return api.get(`/users/${userId}/visit-requests`);
  },
  async ownerVisitRequests(ownerId) {
    return api.get(`/owners/${ownerId}/visit-requests`);
  },
  async markNotificationRead(notificationId) {
    return api.patch(`/notifications/${notificationId}/read`);
  },
  async updateVisitRequest(requestId, status) {
    return api.patch(`/visit-requests/${requestId}?status=${encodeURIComponent(status)}`);
  },
};

export { resolveCoordinates };
