import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useProperties } from "../hooks/useProperties";
import { useAuth } from "../hooks/useAuth";
import { propertyService } from "../services/propertyService";
import {
  composeLocationLabel,
  normalizePropertyType,
  resolveApproximateCoordinates,
} from "../utils/propertyLocation";

const PROPERTY_TYPES = ["Departamento", "Casa", "Oficina", "Local"];

export default function PublishPropertyScreen({ navigation }) {
  const { addProperty, refreshProperties } = useProperties();
  const auth = useAuth();
  const fileInputRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const pinMarkerRef = useRef(null);
  const [form, setForm] = useState({
    title: "",
    street: "",
    number: "",
    city: "",
    province: "",
    price: "",
    type: "",
    rooms: "",
    bathrooms: "",
    area: "",
    description: "",
  });
  const [selectedImages, setSelectedImages] = useState([]);
  const [previewCoordinates, setPreviewCoordinates] = useState(null);
  const [manualCoordinates, setManualCoordinates] = useState(null);
  const [previewStatus, setPreviewStatus] = useState("idle");
  const primaryImage = useMemo(() => selectedImages[0] || null, [selectedImages]);
  const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  const locationPreview = useMemo(
    () =>
      composeLocationLabel({
        street: form.street,
        number: form.number,
        city: form.city,
        province: form.province,
      }),
    [form.street, form.number, form.city, form.province]
  );

  const approximateCenter = useMemo(
    () => resolveApproximateCoordinates({ city: form.city, province: form.province }),
    [form.city, form.province]
  );

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  useEffect(() => {
    let cancelled = false;

    if (!locationPreview) {
      setPreviewCoordinates(null);
      setManualCoordinates(null);
      setPreviewStatus("idle");
      return undefined;
    }

    setManualCoordinates(null);
    setPreviewStatus("loading");

    if (approximateCenter) {
      setPreviewCoordinates(approximateCenter);
      setPreviewStatus("ready");
    }

    const timer = setTimeout(async () => {
      try {
        const coordinates = await propertyService.geocode(locationPreview);
        if (cancelled) return;

        if (coordinates?.latitude != null && coordinates?.longitude != null) {
          setPreviewCoordinates(coordinates);
          setPreviewStatus("ready");
        } else {
          if (!approximateCenter) {
            setPreviewCoordinates(null);
            setPreviewStatus("not-found");
          }
        }
      } catch {
        if (cancelled) return;
        if (!approximateCenter) {
          setPreviewCoordinates(null);
          setPreviewStatus("error");
        }
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [approximateCenter, locationPreview]);

  useEffect(() => {
    if (Platform.OS !== "web" || !googleMapsApiKey || !mapContainerRef.current || !locationPreview) {
      return undefined;
    }

    let cancelled = false;
    let clickListener = null;
    let dragEndListener = null;

    const center = manualCoordinates || previewCoordinates || approximateCenter || {
      latitude: -24.7829,
      longitude: -65.4117,
    };

    const renderMap = () => {
      if (cancelled || !window.google?.maps || !mapContainerRef.current) return;

      const map = new window.google.maps.Map(mapContainerRef.current, {
        center: { lat: Number(center.latitude), lng: Number(center.longitude) },
        zoom: 16,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
      });

      mapInstanceRef.current = map;

      const marker = new window.google.maps.Marker({
        position: { lat: Number(center.latitude), lng: Number(center.longitude) },
        map,
        draggable: true,
        title: "Pin de la propiedad",
      });

      pinMarkerRef.current = marker;

      clickListener = map.addListener("click", (event) => {
        if (!event?.latLng) return;
        const nextCoordinates = {
          latitude: event.latLng.lat(),
          longitude: event.latLng.lng(),
        };
        setManualCoordinates(nextCoordinates);
        marker.setPosition(nextCoordinates);
        map.panTo(nextCoordinates);
      });

      dragEndListener = marker.addListener("dragend", () => {
        const position = marker.getPosition();
        if (!position) return;

        const nextCoordinates = {
          latitude: position.lat(),
          longitude: position.lng(),
        };
        setManualCoordinates(nextCoordinates);
      });
    };

    const loadScript = () => {
      if (window.google?.maps) {
        renderMap();
        return;
      }

      const existing = document.getElementById("google-maps-js-publish");
      if (existing) {
        window.__inmogoInitPublishMap = renderMap;
        return;
      }

      window.__inmogoInitPublishMap = renderMap;
      const script = document.createElement("script");
      script.id = "google-maps-js-publish";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleMapsApiKey)}&callback=__inmogoInitPublishMap&v=weekly`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    };

    loadScript();

    return () => {
      cancelled = true;
      if (clickListener) {
        window.google?.maps?.event?.removeListener?.(clickListener);
      }
      if (dragEndListener) {
        window.google?.maps?.event?.removeListener?.(dragEndListener);
      }
      if (pinMarkerRef.current) {
        pinMarkerRef.current.setMap(null);
        pinMarkerRef.current = null;
      }
      mapInstanceRef.current = null;
    };
  }, [approximateCenter, googleMapsApiKey, locationPreview, manualCoordinates, previewCoordinates]);

  const openFilePicker = () => {
    if (Platform.OS !== "web") {
      Alert.alert(
        "Fotos",
        "Por ahora la carga de fotos está habilitada en la versión web. En móvil lo dejamos listo en el siguiente paso."
      );
      return;
    }

    fileInputRef.current?.click?.();
  };

  const handleFilesSelected = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) return;

    try {
      const images = await Promise.all(files.map(readFileAsDataUrl));
      setSelectedImages((current) => [...current, ...images].slice(0, 6));
    } catch {
      Alert.alert("Error", "No pudimos leer una de las imágenes.");
    }
  };

  const removeImage = (indexToRemove) => {
    setSelectedImages((current) => current.filter((_, index) => index !== indexToRemove));
  };

  const handlePublish = async () => {
    if (!form.title || !locationPreview || !form.price) {
      Alert.alert(
        "Faltan datos",
        "Completá al menos título, calle, ciudad y precio para publicar."
      );
      return;
    }

    try {
      const coordinates =
        manualCoordinates ||
        previewCoordinates ||
        (await propertyService.geocode(locationPreview).catch(() => null));

      const created = await addProperty({
        title: form.title.trim(),
        location: locationPreview,
        ...(coordinates || {}),
        price: Number(form.price) || 0,
        type: normalizePropertyType(form.type.trim() || "Propiedad"),
        rooms: Number(form.rooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        area: Number(form.area) || 0,
        description: form.description.trim() || "",
        image: primaryImage,
        owner_id: auth?.user?.id || null,
      });

      if (created?.id && selectedImages.length > 0) {
        for (const url of selectedImages) {
          await propertyService.uploadImage(created.id, url);
        }
      }

      await refreshProperties();

      Alert.alert("Publicada", "La propiedad se cargó correctamente.");
      setForm(emptyForm());
      setSelectedImages([]);
      setManualCoordinates(null);
    } catch {
      Alert.alert("Error", "No pudimos publicar la propiedad.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator
    >
      <AppHeader navigation={navigation} />

      <View style={styles.card}>
        <Text style={styles.title}>Publicar propiedad</Text>
        <Text style={styles.subtitle}>Cargá los datos principales del inmueble</Text>

        <TextInput
          style={styles.input}
          placeholder="Título de la propiedad"
          value={form.title}
          onChangeText={(value) => setField("title", value)}
        />

        <Text style={styles.sectionLabel}>Dirección del inmueble</Text>
        <View style={styles.row}>
          <View style={styles.halfColumn}>
            <Text style={styles.fieldLabel}>Calle</Text>
            <TextInput
              style={styles.input}
              placeholder="Av. Siempre Viva"
              value={form.street}
              onChangeText={(value) => setField("street", value)}
            />
          </View>
          <View style={styles.smallFieldWrap}>
            <Text style={styles.fieldLabel}>Numero</Text>
            <TextInput
              style={[styles.input, styles.smallInput]}
              placeholder="1234"
              value={form.number}
              onChangeText={(value) => setField("number", value)}
              keyboardType="numeric"
            />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.halfColumn}>
            <Text style={styles.fieldLabel}>Ciudad</Text>
            <TextInput
              style={[styles.input, styles.fieldInput]}
              placeholder="Ej: Rosario"
              value={form.city}
              onChangeText={(value) => setField("city", value)}
            />
          </View>
          <View style={styles.halfColumn}>
            <Text style={styles.fieldLabel}>Provincia</Text>
            <TextInput
              style={[styles.input, styles.fieldInput]}
              placeholder="Ej: Santa Fe"
              value={form.province}
              onChangeText={(value) => setField("province", value)}
            />
          </View>
        </View>

        <View style={styles.previewBox}>
          <Text style={styles.previewLabel}>Vista previa de ubicación</Text>
          <Text style={styles.previewText}>
            {locationPreview || "Completá los campos de dirección para generar la ubicación."}
          </Text>
          <Text style={styles.previewHint}>
            {previewStatus === "loading"
              ? "Buscando ubicación en el mapa..."
              : previewCoordinates
              ? "Ubicación detectada y lista para el mapa."
              : "Si no detecta coordenadas, igual podés publicar. El mapa se ajusta cuando reconoce la dirección."}
          </Text>
        </View>

        {Platform.OS === "web" ? (
          <View style={styles.manualMapBox}>
            <View style={styles.manualMapHeader}>
              <View>
                <Text style={styles.manualMapTitle}>Pin manual</Text>
                <Text style={styles.manualMapSubtitle}>
                  Tocá el mapa o arrastrá el pin para fijar la ubicación exacta.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.manualMapReset}
                onPress={() => setManualCoordinates(null)}
                disabled={!manualCoordinates}
              >
                <Text
                  style={[
                    styles.manualMapResetText,
                    !manualCoordinates && styles.manualMapResetTextDisabled,
                  ]}
                >
                  Limpiar pin
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.manualMap}>
              {googleMapsApiKey ? (
                <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />
              ) : (
                <View style={styles.manualMapFallback}>
                  <Text style={styles.manualMapFallbackText}>
                    Falta configurar EXPO_PUBLIC_GOOGLE_MAPS_API_KEY.
                  </Text>
                </View>
              )}
            </View>

            <Text style={styles.manualMapCoords}>
              {manualCoordinates
                ? "Pin manual seleccionado."
                : previewCoordinates
                ? "Usando ubicación detectada."
                : "El mapa se centra en la dirección cargada."}
            </Text>
          </View>
        ) : null}

        <Text style={styles.fieldLabel}>Precio mensual</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej: 800000"
          keyboardType="numeric"
          value={form.price}
          onChangeText={(value) => setField("price", value)}
        />
        <Text style={styles.fieldLabel}>Tipo de inmueble</Text>
        <View style={styles.typeSelector}>
          {PROPERTY_TYPES.map((type) => {
            const active = normalizePropertyType(form.type) === type;
            return (
              <TouchableOpacity
                key={type}
                style={[styles.typeChip, active && styles.typeChipActive]}
                onPress={() => setField("type", type)}
              >
                <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                  {type}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TextInput
          style={styles.input}
          placeholder="Cantidad de ambientes"
          keyboardType="numeric"
          value={form.rooms}
          onChangeText={(value) => setField("rooms", value)}
        />
        <TextInput
          style={styles.input}
          placeholder="Baños"
          keyboardType="numeric"
          value={form.bathrooms}
          onChangeText={(value) => setField("bathrooms", value)}
        />
        <TextInput
          style={styles.input}
          placeholder="Metros cuadrados"
          keyboardType="numeric"
          value={form.area}
          onChangeText={(value) => setField("area", value)}
        />

        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Descripción"
          multiline
          value={form.description}
          onChangeText={(value) => setField("description", value)}
        />

        <View style={styles.galleryBox}>
          <View style={styles.galleryHeader}>
            <View>
              <Text style={styles.galleryTitle}>Fotos del inmueble</Text>
              <Text style={styles.gallerySubtitle}>
                {selectedImages.length > 0
                  ? `${selectedImages.length} foto${selectedImages.length === 1 ? "" : "s"} cargada${selectedImages.length === 1 ? "" : "s"}`
                  : "Subí imágenes para que la publicación se vea mejor"}
              </Text>
            </View>

            <TouchableOpacity style={styles.imageButton} onPress={openFilePicker}>
              <Text style={styles.imageButtonText}>Agregar fotos</Text>
            </TouchableOpacity>
          </View>

          {Platform.OS === "web" ? (
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              style={styles.hiddenInput}
            />
          ) : null}

          {selectedImages.length > 0 ? (
            <View style={styles.previewGrid}>
              {selectedImages.map((uri, index) => (
                <TouchableOpacity
                  key={`${uri.slice(0, 24)}-${index}`}
                  style={styles.previewItem}
                  onPress={() => removeImage(index)}
                >
                  <Image source={{ uri }} style={styles.previewImage} />
                  <Text style={styles.removeHint}>Tocá para quitar</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>

          <TouchableOpacity style={styles.button} onPress={handlePublish}>
            <Text style={styles.buttonText}>Publicar</Text>
          </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function emptyForm() {
  return {
    title: "",
    street: "",
    number: "",
    city: "",
    province: "",
    price: "",
    type: "",
    rooms: "",
    bathrooms: "",
    area: "",
    description: "",
  };
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read file"));
    reader.readAsDataURL(file);
  });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  content: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 24,
  },
  card: { width: "100%", maxWidth: 860 },
  title: { fontSize: 24, fontWeight: "800", color: colors.dark, marginTop: 8 },
  subtitle: { color: colors.muted, marginTop: 6, marginBottom: 16 },
  fieldLabel: {
    width: "100%",
    color: colors.dark,
    fontWeight: "700",
    marginBottom: 8,
  },
  halfColumn: {
    flex: 1,
  },
  choiceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  choiceChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: colors.white,
  },
  choiceChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  choiceChipText: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 12,
  },
  choiceChipTextActive: {
    color: colors.white,
  },
  typeSelector: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  typeChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.white,
  },
  typeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeChipText: {
    color: colors.text,
    fontWeight: "700",
  },
  typeChipTextActive: {
    color: colors.white,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 10,
    marginTop: 4,
  },
  row: { flexDirection: "row", gap: 12 },
  halfInput: { flex: 1 },
  smallInput: { width: 110 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 12,
  },
  previewBox: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  previewLabel: { color: colors.primary, fontWeight: "800", marginBottom: 6 },
  previewText: { color: colors.dark, fontWeight: "700", lineHeight: 21 },
  previewHint: { color: colors.muted, marginTop: 6, lineHeight: 20, fontSize: 13 },
  manualMapBox: {
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 16,
    backgroundColor: "#EFF6FF",
    padding: 14,
    marginBottom: 12,
  },
  manualMapHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 10,
  },
  manualMapTitle: { color: colors.primary, fontWeight: "800", fontSize: 15 },
  manualMapSubtitle: { color: colors.muted, marginTop: 4, maxWidth: 540 },
  manualMapReset: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  manualMapResetText: { color: colors.primary, fontWeight: "800", fontSize: 12 },
  manualMapResetTextDisabled: { color: colors.muted },
  manualMap: {
    height: 240,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#dbeafe",
  },
  manualMapFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  manualMapFallbackText: { color: colors.muted, textAlign: "center" },
  manualMapCoords: {
    marginTop: 10,
    color: colors.dark,
    fontWeight: "700",
    fontSize: 13,
  },
  textarea: { height: 96, textAlignVertical: "top" },
  galleryBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 14,
    marginBottom: 14,
  },
  galleryHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  galleryTitle: { color: colors.dark, fontWeight: "800", fontSize: 15 },
  gallerySubtitle: { marginTop: 4, color: colors.muted, maxWidth: 480 },
  imageButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    minWidth: 140,
  },
  imageButtonText: { color: colors.primary, fontWeight: "800" },
  hiddenInput: { display: "none" },
  previewGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  previewItem: { width: 140 },
  previewImage: { width: 140, height: 100, borderRadius: 12, backgroundColor: colors.background },
  removeHint: { marginTop: 6, color: colors.muted, fontSize: 12 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    marginBottom: 24,
  },
  buttonText: { color: colors.white, fontWeight: "800" },
});
