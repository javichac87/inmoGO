import React, { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { formatCurrency } from "../utils/formatCurrency";
import { useAuth } from "../hooks/useAuth";
import { useProperties } from "../hooks/useProperties";
import { composeLocationLabel, normalizePropertyType } from "../utils/propertyLocation";
import { propertyService } from "../services/propertyService";

const PROPERTY_TYPES = ["Departamento", "Casa", "Oficina", "Local"];

export default function MyPropertiesScreen({ navigation }) {
  const auth = useAuth();
  const { properties, messageCounts, updateProperty, deleteProperty, refreshMessageCounts } =
    useProperties();
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [previewCoordinates, setPreviewCoordinates] = useState(null);
  const [previewStatus, setPreviewStatus] = useState("idle");
  const [propertyStats, setPropertyStats] = useState({});
  const [visitRequests, setVisitRequests] = useState([]);

  const ownedProperties = useMemo(() => {
    if (!auth?.user?.id) return [];
    return properties.filter((property) => String(property.owner_id) === String(auth.user.id));
  }, [auth?.user?.id, properties]);

  const selectedProperty = useMemo(
    () => ownedProperties.find((property) => String(property.id) === String(selectedId)) || null,
    [ownedProperties, selectedId]
  );

  useEffect(() => {
    if (!selectedId && ownedProperties.length > 0) {
      setSelectedId(ownedProperties[0].id);
    }
  }, [ownedProperties, selectedId]);

  useEffect(() => {
    if (selectedProperty) {
      setForm(propertyToForm(selectedProperty));
    }
  }, [selectedProperty]);

  const currentLocation = composeLocationLabel({
    street: form.street,
    number: form.number,
    city: form.city,
    province: form.province,
  });

  useEffect(() => {
    let cancelled = false;

    if (!currentLocation) {
      setPreviewCoordinates(null);
      setPreviewStatus("idle");
      return undefined;
    }

    setPreviewStatus("loading");

    const timer = setTimeout(async () => {
      try {
        const coordinates = await propertyService.geocode(currentLocation);
        if (cancelled) return;

        if (coordinates?.latitude != null && coordinates?.longitude != null) {
          setPreviewCoordinates(coordinates);
          setPreviewStatus("ready");
        } else {
          setPreviewCoordinates(null);
          setPreviewStatus("not-found");
        }
      } catch {
        if (cancelled) return;
        setPreviewCoordinates(null);
        setPreviewStatus("error");
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentLocation]);

  useEffect(() => {
    refreshMessageCounts(auth?.user?.id);
  }, [auth?.user?.id, refreshMessageCounts]);

  useEffect(() => {
    let cancelled = false;

    const loadOwnerData = async () => {
      if (!auth?.user?.id || auth.user.role !== "owner") {
        setPropertyStats({});
        setVisitRequests([]);
        return;
      }

      try {
        const [stats, requests] = await Promise.all([
          propertyService.ownerPropertyStats(auth.user.id),
          propertyService.ownerVisitRequests(auth.user.id),
        ]);

        if (cancelled) return;

        setPropertyStats(
          Array.isArray(stats)
            ? stats.reduce((accumulator, item) => {
                accumulator[String(item.property_id)] = item;
                return accumulator;
              }, {})
            : {}
        );
        setVisitRequests(Array.isArray(requests) ? requests : []);
      } catch {
        if (!cancelled) {
          setPropertyStats({});
          setVisitRequests([]);
        }
      }
    };

    loadOwnerData();

    return () => {
      cancelled = true;
    };
  }, [auth?.user?.id, auth?.user?.role]);

  const handleSelect = (property) => {
    setSelectedId(property.id);
    setForm(propertyToForm(property));
  };

  const handleRefreshCoordinates = async () => {
    if (!selectedProperty) return;

    const location = composeLocationLabel({
      street: form.street,
      number: form.number,
      city: form.city,
      province: form.province,
    });

    if (!location) {
      Alert.alert("Faltan datos", "CompletÃ¡ la direcciÃ³n antes de recalcular.");
      return;
    }

    try {
      const coordinates =
        previewCoordinates || (await propertyService.geocode(location).catch(() => null));

      if (!coordinates?.latitude || !coordinates?.longitude) {
        Alert.alert(
          "Sin coordenadas",
          "No pudimos detectar una ubicaciÃ³n precisa. ProbÃ¡ agregando ciudad y provincia."
        );
        return;
      }

      await updateProperty(selectedProperty.id, {
        title: form.title.trim(),
        location,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        price: Number(form.price) || 0,
        type: normalizePropertyType(form.type.trim() || "Propiedad"),
        rooms: Number(form.rooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        area: Number(form.area) || 0,
        description: form.description.trim(),
        owner_id: auth?.user?.id || selectedProperty.owner_id || null,
      });

      setPreviewCoordinates(coordinates);
      setPreviewStatus("ready");
      Alert.alert("Listo", "Recalculamos la ubicaciÃ³n de la propiedad.");
    } catch {
      Alert.alert("Error", "No se pudo recalcular la ubicaciÃ³n.");
    }
  };

  const handleSave = async () => {
    if (!selectedProperty) return;

    const location = composeLocationLabel({
      street: form.street,
      number: form.number,
      city: form.city,
      province: form.province,
    });

    if (!form.title.trim() || !location || !form.price) {
      Alert.alert("Faltan datos", "Completá título, dirección y precio antes de guardar.");
      return;
    }

    try {
      const coordinates =
        previewCoordinates || (await propertyService.geocode(location).catch(() => null));

      await updateProperty(selectedProperty.id, {
        title: form.title.trim(),
        location,
        ...(coordinates || {}),
        price: Number(form.price) || 0,
        type: normalizePropertyType(form.type.trim() || "Propiedad"),
        rooms: Number(form.rooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        area: Number(form.area) || 0,
        description: form.description.trim(),
        owner_id: auth?.user?.id || selectedProperty.owner_id || null,
      });
      Alert.alert("Listo", "La propiedad fue actualizada.");
    } catch {
      Alert.alert("Error", "No se pudo actualizar la propiedad.");
    }
  };

  const handleDelete = (property) => {
    Alert.alert("Eliminar inmueble", "¿Querés borrar esta publicación?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          await deleteProperty(property.id);
          if (String(selectedId) === String(property.id)) {
            setSelectedId(null);
            setForm(emptyForm());
          }
        },
      },
    ]);
  };

  const handleRequestUpdate = async (requestId, status) => {
    try {
      await propertyService.updateVisitRequest(requestId, status);
      const [updatedStats, updatedRequests] = await Promise.all([
        propertyService.ownerPropertyStats(auth.user.id),
        propertyService.ownerVisitRequests(auth.user.id),
      ]);
      setPropertyStats(
        Array.isArray(updatedStats)
          ? updatedStats.reduce((accumulator, item) => {
              accumulator[String(item.property_id)] = item;
              return accumulator;
            }, {})
          : {}
      );
      setVisitRequests(Array.isArray(updatedRequests) ? updatedRequests : []);
    } catch {
      Alert.alert("Error", "No pudimos actualizar la solicitud.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.content}>
        <AppHeader navigation={navigation} />

        <Text style={styles.title}>Mis inmuebles</Text>
        <Text style={styles.subtitle}>
          Editá y administrá las publicaciones que cargaste como propietario.
        </Text>

        <TouchableOpacity
          style={styles.publishButton}
          onPress={() => navigation.navigate("Publicar")}
        >
          <Text style={styles.publishButtonText}>Publicar nuevo inmueble</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Mis publicaciones</Text>

        {ownedProperties.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Todavía no tenés publicaciones</Text>
            <Text style={styles.emptyText}>
              Publicá tu primer inmueble para empezar a recibir consultas.
            </Text>
          </View>
        ) : (
          ownedProperties.map((property) => {
            const active = String(property.id) === String(selectedId);
            const stats = propertyStats[String(property.id)] || {};

            return (
              <TouchableOpacity
                key={property.id}
                style={[styles.card, active && styles.cardActive]}
                onPress={() => handleSelect(property)}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{property.title}</Text>
                    <Text style={styles.cardSubtitle}>{property.location}</Text>
                    <View style={styles.statsRow}>
                      <StatChip label="Vistas" value={stats.views_count ?? 0} />
                      <StatChip label="Solicitudes" value={stats.requests_count ?? 0} />
                      <StatChip label="Aceptadas" value={stats.accepted_count ?? 0} />
                    </View>
                  </View>
                  <View style={styles.priceStack}>
                    <Text style={styles.cardPrice}>{formatCurrency(property.price)}</Text>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {messageCounts[String(property.id)] || 0} consultas
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.actionButton} onPress={() => handleSelect(property)}>
                    <Text style={styles.actionButtonText}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDelete(property)}
                  >
                    <Text style={[styles.actionButtonText, styles.deleteButtonText]}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {auth?.user?.role === "owner" ? (
          <>
            <Text style={styles.sectionTitle}>Solicitudes de visita</Text>

            {visitRequests.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Todavía no hay solicitudes</Text>
                <Text style={styles.emptyText}>
                  Cuando un inquilino pida ver una propiedad, te va a aparecer acá.
                </Text>
              </View>
            ) : (
              visitRequests.map((request) => (
                <View key={request.id} style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestTitle}>{request.property_title}</Text>
                      <Text style={styles.requestSubtitle}>{request.property_location}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        request.status === "accepted" && styles.statusAccepted,
                        request.status === "rejected" && styles.statusRejected,
                        request.status === "pending" && styles.statusPending,
                      ]}
                    >
                      <Text style={styles.statusText}>{statusLabel(request.status)}</Text>
                    </View>
                  </View>

                  <Text style={styles.requestMeta}>
                    Solicitante: {request.tenant_name || "Inquilino"}
                  </Text>

                  {request.status === "pending" ? (
                    <View style={styles.requestActions}>
                      <TouchableOpacity
                        style={[styles.requestActionButton, styles.acceptButton]}
                        onPress={() => handleRequestUpdate(request.id, "accepted")}
                      >
                        <Text style={styles.requestActionText}>Aceptar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.requestActionButton, styles.rejectButton]}
                        onPress={() => handleRequestUpdate(request.id, "rejected")}
                      >
                        <Text style={[styles.requestActionText, styles.rejectButtonText]}>
                          Rechazar
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </>
        ) : null}

        {selectedProperty ? (
          <>
            <Text style={styles.sectionTitle}>Editar publicación</Text>

            <TextInput
              style={styles.input}
              value={form.title}
              onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
              placeholder="Título"
            />

            <Text style={styles.sectionLabel}>Dirección del inmueble</Text>
            <View style={styles.row}>
              <View style={styles.halfColumn}>
                <Text style={styles.sectionLabel}>Calle</Text>
                <TextInput
                  style={styles.input}
                  value={form.street}
                  onChangeText={(value) => setForm((current) => ({ ...current, street: value }))}
                  placeholder="Av. Siempre Viva"
                />
              </View>
              <View style={styles.smallFieldWrap}>
                <Text style={styles.sectionLabel}>Numero</Text>
                <TextInput
                  style={[styles.input, styles.smallInput]}
                  value={form.number}
                  onChangeText={(value) => setForm((current) => ({ ...current, number: value }))}
                  placeholder="1234"
                  keyboardType="numeric"
                />
              </View>
            </View>            <Text style={styles.sectionLabel}>Ciudad</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Rosario"
              value={form.city}
              onChangeText={(value) => setForm((current) => ({ ...current, city: value }))}
            />

            <Text style={styles.sectionLabel}>Provincia</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Santa Fe"
              value={form.province}
              onChangeText={(value) => setForm((current) => ({ ...current, province: value }))}
            />

            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>Vista previa de ubicacion</Text>
              <Text style={styles.previewText}>
                {currentLocation || "Completa los campos de direccion para generar la ubicacion."}
              </Text>
              <Text style={styles.previewHint}>
                {previewStatus === "loading"
                  ? "Buscando ubicacion en el mapa..."
                  : previewCoordinates
                  ? "Ubicacion detectada y lista para el mapa."
                  : "Si no detecta coordenadas, la propiedad se guarda igual, pero no aparecera en el mapa hasta reconocer la direccion."}
              </Text>
            </View>

            <TouchableOpacity style={styles.secondaryButton} onPress={handleRefreshCoordinates}>
              <Text style={styles.secondaryButtonText}>Recalcular ubicacion</Text>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>Precio</Text>
            <TextInput
              style={styles.input}
              value={form.price}
              onChangeText={(value) => setForm((current) => ({ ...current, price: value }))}
              placeholder="Ej: 800000"
              keyboardType="numeric"
            />
            <Text style={styles.sectionLabel}>Tipo de inmueble</Text>
            <View style={styles.typeSelector}>
              {PROPERTY_TYPES.map((type) => {
                const active = normalizePropertyType(form.type) === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                    onPress={() => setForm((current) => ({ ...current, type }))}
                  >
                    <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Ambientes</Text>
            <TextInput
              style={styles.input}
              value={form.rooms}
              onChangeText={(value) => setForm((current) => ({ ...current, rooms: value }))}
              placeholder="Cantidad de ambientes"
              keyboardType="numeric"
            />
            <Text style={styles.sectionLabel}>Banos</Text>
            <TextInput
              style={styles.input}
              value={form.bathrooms}
              onChangeText={(value) => setForm((current) => ({ ...current, bathrooms: value }))}
              placeholder="Cantidad de banos"
              keyboardType="numeric"
            />

            <Text style={styles.sectionLabel}>Metros cuadrados</Text>
            <TextInput
              style={styles.input}
              value={form.area}
              onChangeText={(value) => setForm((current) => ({ ...current, area: value }))}
              placeholder="Ej: 140"
              keyboardType="numeric"
            />

            <TextInput
              style={[styles.input, styles.textarea]}
              value={form.description}
              onChangeText={(value) =>
                setForm((current) => ({ ...current, description: value }))
              }
              placeholder="Descripcion"
              multiline
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Guardar cambios</Text>
            </TouchableOpacity>
          </>
        ) : null}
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

function propertyToForm(property) {
  const [street, number, city, province] = splitLocation(property.location || "");

  return {
    title: property.title || "",
    street,
    number,
    city,
    province,
    price: property.price != null ? String(property.price) : "",
    type: property.type || "",
    rooms: property.rooms != null ? String(property.rooms) : "",
    bathrooms: property.bathrooms != null ? String(property.bathrooms) : "",
    area: property.area != null ? String(property.area) : "",
    description: property.description || "",
  };
}

function splitLocation(location) {
  const parts = location
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const streetPart = parts[0] || "";
  const [street, ...numberParts] = streetPart.split(" ");
  const number = numberParts.join(" ");

  const province = parts.length >= 3 ? parts[parts.length - 1] : "";
  const city = parts.length >= 2 ? parts[parts.length - 2] : "";

  return [street || "", number || "", city || "", province || ""];
}

function statusLabel(status) {
  if (status === "accepted") return "Aceptada";
  if (status === "rejected") return "Rechazada";
  return "Pendiente";
}

function StatChip({ label, value }) {
  return (
    <View style={styles.statChip}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: 44 },
  content: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingTop: 0,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.dark,
    marginTop: 12,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 22,
  },
  publishButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    alignSelf: "center",
    width: "100%",
    maxWidth: 360,
    marginBottom: 22,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  publishButtonText: { color: colors.white, fontWeight: "800" },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 10,
    marginTop: 2,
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
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontWeight: "800",
  },
  emptyState: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginBottom: 18,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: colors.dark },
  emptyText: { marginTop: 8, color: colors.muted, lineHeight: 22 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
  },
  cardActive: {
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  cardTitle: { fontSize: 16, fontWeight: "800", color: colors.dark },
  cardSubtitle: { marginTop: 4, color: colors.muted },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  statChip: {
    minWidth: 74,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  statValue: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: 16,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
    fontWeight: "700",
  },
  priceStack: { alignItems: "flex-end", gap: 8 },
  cardPrice: { color: colors.primary, fontWeight: "800" },
  badge: {
    backgroundColor: "#E0F2FE",
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  badgeText: { color: "#0369A1", fontWeight: "800", fontSize: 12 },
  cardActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  actionButton: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionButtonText: { color: colors.dark, fontWeight: "800" },
  deleteButton: { backgroundColor: "#FEE2E2", borderColor: "#FECACA" },
  deleteButtonText: { color: colors.danger },
  requestCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  requestHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  requestTitle: {
    color: colors.dark,
    fontSize: 15,
    fontWeight: "800",
  },
  requestSubtitle: {
    color: colors.muted,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusPending: {
    backgroundColor: "#FEF3C7",
  },
  statusAccepted: {
    backgroundColor: "#DCFCE7",
  },
  statusRejected: {
    backgroundColor: "#FEE2E2",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.dark,
  },
  requestMeta: {
    color: colors.text,
    marginTop: 12,
  },
  requestActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  requestActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  acceptButton: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  rejectButton: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },
  requestActionText: {
    fontWeight: "800",
    color: colors.dark,
  },
  rejectButtonText: {
    color: "#B91C1C",
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 12,
  },
  textarea: { height: 96, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 12 },
  halfInput: { flex: 1 },
  smallInput: { width: 110 },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 6,
  },
  saveButtonText: { color: colors.white, fontWeight: "800" },
});
