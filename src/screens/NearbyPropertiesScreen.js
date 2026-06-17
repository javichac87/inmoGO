import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  LocateFixed,
  MapPin,
  RefreshCw,
  Home,
  Search,
  Heart,
  MessageCircle,
  UserRound,
} from "lucide-react-native";

import AppHeader from "../components/AppHeader";
import PropertyCard from "../components/PropertyCard";
import { colors } from "../theme/colors";
import { useFavorites } from "../hooks/useFavorites";
import { useProperties } from "../hooks/useProperties";
import { formatDistance, haversineDistanceKm } from "../utils/propertyLocation";

export default function NearbyPropertiesScreen({ navigation }) {
  const { properties } = useProperties();
  const { favorites, toggleFavorite } = useFavorites();
  const [location, setLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const [error, setError] = useState("");

  const requestLocation = () => {
    setLoadingLocation(true);
    setError("");

    const geo = globalThis?.navigator?.geolocation;
    if (!geo) {
      setError("Este navegador no permite acceder a la ubicacion.");
      setLoadingLocation(false);
      return;
    }

    geo.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLoadingLocation(false);
      },
      (err) => {
        setError(err.message || "No pudimos obtener tu ubicacion.");
        setLoadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  const nearbyProperties = useMemo(() => {
    if (!location) return [];

    return properties
      .map((property) => {
        if (property.latitude == null || property.longitude == null) return null;

        const distanceKm = haversineDistanceKm(location, {
          latitude: Number(property.latitude),
          longitude: Number(property.longitude),
        });

        return { ...property, distanceKm };
      })
      .filter(Boolean)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [location, properties]);

  const mapItems = useMemo(() => {
    if (!location) return [];

    const items = [
      {
        id: "me",
        kind: "user",
        title: "Tu ubicacion",
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
      },
    ];

    nearbyProperties.forEach((property) => {
      items.push({
        id: String(property.id),
        kind: "property",
        title: property.title,
        location: property.location,
        latitude: Number(property.latitude),
        longitude: Number(property.longitude),
        property,
      });
    });

    return items;
  }, [location, nearbyProperties]);

  useEffect(() => {
    if (Platform.OS !== "web") return undefined;

    const handleMessage = (event) => {
      try {
        const payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (payload?.type === "property") {
          const found = mapItems.find((item) => String(item.id) === String(payload.id));
          if (found?.property) {
            navigation.navigate("PropertyDetail", { property: found.property });
          }
        }
      } catch {
        // ignore malformed messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [mapItems, navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.body}>
        <AppHeader navigation={navigation} style={{ paddingHorizontal: 18 }} />

        <View style={styles.hero}>
          <Text style={styles.kicker}>Cerca de ti</Text>
          <Text style={styles.title}>Inmuebles mas cercanos a tu ubicacion</Text>
          <Text style={styles.subtitle}>
            Usamos la ubicacion del inquilino para ordenar las propiedades por distancia real.
          </Text>

          <View style={styles.locationCard}>
            <LocateFixed color={colors.primary} size={22} />
            <View style={styles.locationTextWrap}>
              <Text style={styles.locationLabel}>Tu ubicacion</Text>
              <Text style={styles.locationValue}>
                {location
                  ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
                  : loadingLocation
                  ? "Buscando..."
                  : "No disponible"}
              </Text>
            </View>

            <TouchableOpacity style={styles.retryButton} onPress={requestLocation}>
              <RefreshCw color={colors.primary} size={18} />
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <View style={styles.results}>
          {loadingLocation ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : nearbyProperties.length === 0 ? (
            <ScrollView contentContainerStyle={styles.emptyWrap}>
              <MapPin color={colors.primary} size={30} />
              <Text style={styles.emptyTitle}>Todavia no hay propiedades cercanas</Text>
              <Text style={styles.emptyText}>
                Proba con otra ubicacion o revisa que las publicaciones tengan coordenadas.
              </Text>
            </ScrollView>
          ) : (
            <FlatList
              data={nearbyProperties}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.list}
              style={styles.resultsList}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <View style={styles.mapCard}>
                  <View style={styles.mapHeader}>
                    <View>
                      <Text style={styles.mapTitle}>Mapa real</Text>
                      <Text style={styles.mapSubtitle}>Toca un pin para abrir la propiedad.</Text>
                    </View>

                    <View style={styles.legend}>
                      <LegendDot color={colors.primary} label="Vos" />
                      <LegendDot color={colors.danger} label="Inmueble" />
                    </View>
                  </View>

                  <RealMap location={location} items={mapItems} navigation={navigation} />
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.cardWrap}>
                  <View style={styles.distanceBadge}>
                    <Text style={styles.distanceText}>{formatDistance(item.distanceKm)}</Text>
                  </View>
                  <PropertyCard
                    property={item}
                    onPress={() => navigation.navigate("PropertyDetail", { property: item })}
                    onToggleFavorite={() => toggleFavorite(item)}
                    isFavorite={favorites.some((favorite) => String(favorite.id) === String(item.id))}
                  />
                </View>
              )}
            />
          )}
        </View>
      </View>

      <BottomNav navigation={navigation} />
    </View>
  );
}

function BottomNav({ navigation }) {
  const tabs = [
    { label: "Inicio", icon: Home, route: "Inicio" },
    { label: "Buscar", icon: Search, route: "Buscar" },
    { label: "Guardados", icon: Heart, route: "Guardados" },
    { label: "Mensajes", icon: MessageCircle, route: "Mensajes" },
    { label: "Perfil", icon: UserRound, route: "Perfil" },
  ];

  const goToTab = (route) => {
    navigation.navigate("MainTabs", { screen: route });
  };

  return (
    <View style={styles.bottomNav}>
      {tabs.map(({ label, icon: Icon, route }) => (
        <TouchableOpacity key={label} style={styles.bottomNavItem} onPress={() => goToTab(route)}>
          <Icon color={colors.primary} size={24} strokeWidth={2.3} />
          <Text style={styles.bottomNavLabel}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function RealMap({ location, items, navigation }) {
  const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  const html = useMemo(() => {
    const center = location
      ? {
          latitude: Number(location.latitude),
          longitude: Number(location.longitude),
        }
      : {
          latitude: -34.6037,
          longitude: -58.3816,
        };

    const serializedItems = items.map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      location: item.location || "",
      latitude: item.latitude,
      longitude: item.longitude,
      distanceText: item.distanceKm != null ? formatDistance(item.distanceKm) : "",
    }));

    if (Platform.OS === "web" && googleMapsApiKey) {
      return buildGoogleMapsHtml({
        center,
        items: serializedItems,
        apiKey: googleMapsApiKey,
      });
    }

    return `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <style>
      html, body, #map { width:100%; height:100%; margin:0; padding:0; }
      #map { background:#eaf2ff; }
      .marker {
        width:30px; height:30px; border-radius:999px; display:flex; align-items:center; justify-content:center;
        color:#fff; font-size:18px; border:2px solid #fff; box-shadow:0 10px 20px rgba(15,23,42,.25);
      }
      .marker.user { background:#0b5cff; }
      .marker.property { background:#ef4444; }
      .popup-title { font-weight:700; margin-bottom:4px; color:#0f172a; }
      .popup-subtitle { color:#64748b; font-size:12px; margin-bottom:8px; }
      .popup-button {
        display:inline-block; border:0; background:#0b5cff; color:#fff; padding:8px 12px; border-radius:10px;
        font-weight:700; text-decoration:none;
      }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
      const center = ${JSON.stringify(center)};
      const items = ${JSON.stringify(serializedItems)};
      const map = L.map("map", { zoomControl: true, scrollWheelZoom: true }).setView([center.latitude, center.longitude], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      const userIcon = L.divIcon({
        className: "",
        html: '<div class="marker user">•</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const propertyIcon = L.divIcon({
        className: "",
        html: '<div class="marker property">•</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const bounds = [];
      const coordinateCounts = {};
      const duplicateOffsets = [
        [0, 0],
        [0.0012, 0.0012],
        [-0.0012, 0.0012],
        [0.0012, -0.0012],
        [-0.0012, -0.0012],
      ];

      const offsetForItem = (item) => {
        if (item.kind !== "property") {
          return [0, 0];
        }

        const key =
          Number(item.latitude).toFixed(5) + ":" + Number(item.longitude).toFixed(5);
        const currentIndex = coordinateCounts[key] || 0;
        coordinateCounts[key] = currentIndex + 1;
        return duplicateOffsets[currentIndex % duplicateOffsets.length];
      };

      items.forEach((item) => {
        const [latOffset, lngOffset] = offsetForItem(item);
        const latitude = Number(item.latitude) + latOffset;
        const longitude = Number(item.longitude) + lngOffset;

        const marker = L.marker([item.latitude, item.longitude], {
          icon: item.kind === "user" ? userIcon : propertyIcon,
          zIndexOffset: item.kind === "property" ? 1000 : 0,
        }).setLatLng([latitude, longitude]).addTo(map);

        const popupHtml = item.kind === "user"
          ? '<div class="popup-title">Tu ubicacion</div>'
          : '<div class="popup-title">' + item.title + '</div>' +
            '<div class="popup-subtitle">' + (item.location || '') + '</div>' +
            '<div class="popup-subtitle">' + (item.distanceText || '') + '</div>' +
            '<button class="popup-button" id="open-' + item.id + '">Abrir propiedad</button>';

        marker.bindPopup(popupHtml, { closeButton: false, autoPan: true });

        if (item.kind === "property") {
          marker.on("popupopen", function () {
            const button = document.getElementById("open-" + item.id);
            if (button) {
              button.onclick = function () {
                window.parent.postMessage(JSON.stringify({ type: "property", id: item.id }), "*");
              };
            }
          });
        }

        bounds.push([latitude, longitude]);
      });

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [30, 30] });
      }
    </script>
  </body>
</html>`;
  }, [items, location, googleMapsApiKey]);

  if (Platform.OS === "web") {
    if (!googleMapsApiKey) {
      return (
        <View style={styles.realMapWrap}>
          <View style={styles.webMapFallback}>
            <Text style={styles.webMapFallbackTitle}>Google Maps no configurado</Text>
            <Text style={styles.webMapFallbackText}>
              Falta la variable EXPO_PUBLIC_GOOGLE_MAPS_API_KEY.
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.realMapWrap}>
        <GoogleMapsWebMap location={location} items={items} apiKey={googleMapsApiKey} navigation={navigation} />
      </View>
    );
  }

  return (
    <View style={styles.realMapWrap}>
      <NativePropertyMap location={location} items={items} navigation={navigation} />
    </View>
  );
}

function NativePropertyMap({ location, items, navigation }) {
  const mapRef = useRef(null);
  const MapView = require("react-native-maps").default;
  const { Marker, Callout } = require("react-native-maps");

  const center = location
    ? {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
      }
    : {
        latitude: -34.6037,
        longitude: -58.3816,
      };

  const coordinates = useMemo(
    () =>
      items
        .filter((item) => Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude)))
        .map((item) => ({
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
          item,
        })),
    [items]
  );

  useEffect(() => {
    if (!mapRef.current || coordinates.length === 0) return undefined;

    const timer = setTimeout(() => {
      try {
        mapRef.current?.fitToCoordinates(
          coordinates.map(({ latitude, longitude }) => ({ latitude, longitude })),
          {
            edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
            animated: true,
          }
        );
      } catch {
        // ignore fit errors on first render
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [coordinates]);

  return (
    <MapView
      ref={mapRef}
      style={styles.nativeMap}
      initialRegion={{
        ...center,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      }}
      showsUserLocation={false}
      showsMyLocationButton={false}
      zoomControlEnabled={false}
      toolbarEnabled={false}
    >
      {coordinates.map(({ latitude, longitude, item }) => {
        const isUser = item.kind === "user";
        const property = item.property || item;

        return (
          <Marker
            key={`${item.id}-${latitude}-${longitude}`}
            coordinate={{ latitude, longitude }}
            title={item.title || ""}
            description={item.location || ""}
            pinColor={isUser ? colors.primary : colors.danger}
          >
            {!isUser ? (
              <Callout
                tooltip={false}
                onPress={() => navigation.navigate("PropertyDetail", { property })}
              >
                <View style={styles.calloutCard}>
                  <Text style={styles.calloutTitle}>{item.title}</Text>
                  <Text style={styles.calloutSubtitle}>{item.location}</Text>
                  <Text style={styles.calloutAction}>Abrir propiedad</Text>
                </View>
              </Callout>
            ) : null}
          </Marker>
        );
      })}
    </MapView>
  );
}

function GoogleMapsWebMap({ location, items, apiKey, navigation }) {
  const mapRef = useRef(null);

  useEffect(() => {
    if (!apiKey || !mapRef.current) return undefined;

    let cancelled = false;
    const center = location
      ? {
          latitude: Number(location.latitude),
          longitude: Number(location.longitude),
        }
      : {
          latitude: -34.6037,
          longitude: -58.3816,
        };

    const serializedItems = items.map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      location: item.location || "",
      latitude: item.latitude,
      longitude: item.longitude,
    }));

    let map = null;
    let markers = [];

    const buildMap = () => {
      if (cancelled || !window.google?.maps || !mapRef.current) return;

      map = new window.google.maps.Map(mapRef.current, {
        center: { lat: center.latitude, lng: center.longitude },
        zoom: 13,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
      });

      const bounds = new window.google.maps.LatLngBounds();
      const infoWindow = new window.google.maps.InfoWindow();
      const coordinateCounts = {};
      const duplicateOffsets = [
        [0, 0],
        [0.0012, 0.0012],
        [-0.0012, 0.0012],
        [0.0012, -0.0012],
        [-0.0012, -0.0012],
      ];

      const offsetForItem = (item) => {
        if (item.kind !== "property") {
          return [0, 0];
        }

        const key = Number(item.latitude).toFixed(5) + ":" + Number(item.longitude).toFixed(5);
        const currentIndex = coordinateCounts[key] || 0;
        coordinateCounts[key] = currentIndex + 1;
        return duplicateOffsets[currentIndex % duplicateOffsets.length];
      };

      serializedItems.forEach((item) => {
        const [latOffset, lngOffset] = offsetForItem(item);
        const position = {
          lat: Number(item.latitude) + latOffset,
          lng: Number(item.longitude) + lngOffset,
        };
        const marker = new window.google.maps.Marker({
          position,
          map,
          title: item.title || "",
          icon: {
            path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
            fillColor: item.kind === "user" ? "#0b5cff" : "#ef4444",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
            scale: 7,
          },
          zIndex: item.kind === "property" ? 10 : 1,
        });

        markers.push(marker);

        bounds.extend(position);

        if (item.kind === "property") {
          marker.addListener("click", function () {
            const content = `
              <div style="font-family:Arial,sans-serif;max-width:220px">
                <div style="font-weight:700;color:#0f172a;margin-bottom:4px">${escapeHtml(item.title)}</div>
                <div style="color:#64748b;font-size:12px;margin-bottom:8px">${escapeHtml(item.location || "")}</div>
                <button id="open-property" style="border:0;background:#0b5cff;color:#fff;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">Abrir propiedad</button>
              </div>
            `;
            infoWindow.setContent(content);
            infoWindow.open({ map, anchor: marker });

            window.google.maps.event.addListenerOnce(infoWindow, "domready", function () {
              const button = document.getElementById("open-property");
              if (button) {
                button.onclick = function () {
                  navigation.navigate("PropertyDetail", { property: item.property || item });
                };
              }
            });
          });
        } else {
          marker.addListener("click", function () {
            infoWindow.setContent(
              '<div style="font-family:Arial,sans-serif;font-weight:700;color:#0f172a">Tu ubicacion</div>'
            );
            infoWindow.open({ map, anchor: marker });
          });
        }
      });

      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, 48);
      }
    };

    const loadScript = () => {
      if (window.google?.maps) {
        buildMap();
        return;
      }

      const existing = document.getElementById("google-maps-js");
      if (existing) {
        window.__inmogoInitMap = buildMap;
        return;
      }

      window.__inmogoInitMap = buildMap;
      const script = document.createElement("script");
      script.id = "google-maps-js";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=__inmogoInitMap&v=weekly`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    };

    loadScript();

    return () => {
      cancelled = true;
      markers.forEach((marker) => marker.setMap(null));
      markers = [];
      map = null;
    };
  }, [apiKey, items, location, navigation]);

  return <div ref={mapRef} id="google-map" style={{ width: "100%", height: "100%" }} />;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildGoogleMapsHtml({ center, items, apiKey }) {
  const payload = JSON.stringify({ center, items });
  const escapedApiKey = encodeURIComponent(apiKey);

  return `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
    <style>
      html, body, #map { width:100%; height:100%; margin:0; padding:0; }
      #map { background:#eaf2ff; }
      .map-info {
        position:absolute;
        left:12px;
        top:12px;
        z-index:2;
        background:rgba(255,255,255,0.96);
        border-radius:12px;
        padding:10px 12px;
        box-shadow:0 10px 22px rgba(15,23,42,.16);
        font-family:Arial, sans-serif;
        color:#0f172a;
      }
      .map-info strong { display:block; font-size:13px; margin-bottom:2px; }
      .map-info span { font-size:12px; color:#475569; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <div class="map-info">
      <strong>Google Maps</strong>
      <span>Tocá un pin para abrir la propiedad.</span>
    </div>
    <script>
      const payload = ${payload};
      const center = payload.center;
      const items = payload.items;

      function escapeHtml(value) {
        return String(value || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function pinIcon(fillColor) {
        return {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor,
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
          scale: 10,
        };
      }

      function initMap() {
        const map = new google.maps.Map(document.getElementById("map"), {
          center: { lat: center.latitude, lng: center.longitude },
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
        });

        const bounds = new google.maps.LatLngBounds();
        const infoWindow = new google.maps.InfoWindow();

        items.forEach((item) => {
          const position = { lat: Number(item.latitude), lng: Number(item.longitude) };
          const marker = new google.maps.Marker({
            position,
            map,
            title: item.title || "",
            icon: pinIcon(item.kind === "user" ? "#0b5cff" : "#ef4444"),
            zIndex: item.kind === "property" ? 10 : 1,
          });

          bounds.extend(position);

          if (item.kind === "property") {
            marker.addListener("click", function () {
              infoWindow.setContent(
                '<div style="font-family:Arial,sans-serif;max-width:220px">' +
                  '<div style="font-weight:700;color:#0f172a;margin-bottom:4px">' + escapeHtml(item.title) + '</div>' +
                  '<div style="color:#64748b;font-size:12px;margin-bottom:8px">' + escapeHtml(item.location || "") + '</div>' +
                  '<button id="open-property" style="border:0;background:#0b5cff;color:#fff;padding:8px 12px;border-radius:10px;font-weight:700">Abrir propiedad</button>' +
                '</div>'
              );
              infoWindow.open({ map, anchor: marker });

              google.maps.event.addListenerOnce(infoWindow, "domready", function () {
                const button = document.getElementById("open-property");
                if (button) {
                  button.onclick = function () {
                    window.parent.postMessage(JSON.stringify({ type: "property", id: item.id }), "*");
                  };
                }
              });
            });
          } else {
            marker.addListener("click", function () {
              infoWindow.setContent(
                '<div style="font-family:Arial,sans-serif;font-weight:700;color:#0f172a">Tu ubicacion</div>'
              );
              infoWindow.open({ map, anchor: marker });
            });
          }
        });

        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, 48);
        }
      }

      window.initMap = initMap;
    </script>
    <script async defer src="https://maps.googleapis.com/maps/api/js?key=${escapedApiKey}&callback=initMap&v=weekly"></script>
  </body>
</html>`;
}

function LegendDot({ color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  hero: {
    padding: 22,
    paddingTop: 60,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  kicker: {
    color: colors.primary,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800", color: colors.dark },
  subtitle: { marginTop: 10, color: colors.muted, lineHeight: 22 },
  locationCard: {
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  locationTextWrap: { flex: 1 },
  locationLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  locationValue: { marginTop: 4, color: colors.dark, fontWeight: "800" },
  retryButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: { marginTop: 10, color: colors.danger, fontWeight: "600" },
  results: { flex: 1 },
  resultsList: { flex: 1 },
  list: { padding: 22, paddingBottom: 30 },
  mapCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: 18,
  },
  mapHeader: {
    padding: 16,
    gap: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  mapTitle: { fontSize: 18, fontWeight: "800", color: colors.dark },
  mapSubtitle: { marginTop: 4, color: colors.muted, lineHeight: 20 },
  legend: { alignItems: "flex-end", gap: 6 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  realMapWrap: { height: 320, backgroundColor: "#EAF2FF" },
  realMap: { flex: 1 },
  nativeMap: { width: "100%", height: "100%" },
  webMapFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    backgroundColor: "#EAF2FF",
  },
  webMapFallbackTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 6,
  },
  webMapFallbackText: {
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  calloutCard: {
    minWidth: 160,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  calloutTitle: {
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 4,
  },
  calloutSubtitle: {
    color: colors.muted,
    marginBottom: 8,
  },
  calloutAction: {
    color: colors.primary,
    fontWeight: "800",
  },
  cardWrap: { marginBottom: 16 },
  distanceBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#DCFCE7",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 8,
  },
  distanceText: { color: "#166534", fontWeight: "800", fontSize: 12 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 30 },
  emptyTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "800",
    color: colors.dark,
    textAlign: "center",
  },
  emptyText: { marginTop: 8, color: colors.muted, textAlign: "center", lineHeight: 22 },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 10,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minHeight: 54,
  },
  bottomNavLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
});
