import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, useWindowDimensions } from "react-native";
import {
  MapPin,
  Bed,
  Bath,
  Ruler,
  Heart,
  ChevronLeft,
  ChevronRight,
  Home,
  Search,
  Heart as HeartTab,
  MessageCircle,
  UserRound,
} from "lucide-react-native";
import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { formatCurrency } from "../utils/formatCurrency";
import { useFavorites } from "../hooks/useFavorites";
import { useAuth } from "../hooks/useAuth";
import { propertyService } from "../services/propertyService";

export default function PropertyDetailScreen({ navigation, route }) {
  const auth = useAuth();
  const { favorites, toggleFavorite } = useFavorites();
  const initialProperty = route?.params?.property || null;
  const [property, setProperty] = useState(initialProperty);
  const [propertyStats, setPropertyStats] = useState(null);
  const [visitRequest, setVisitRequest] = useState(null);
  const [requestingVisit, setRequestingVisit] = useState(false);
  const images = useMemo(() => getPropertyImages(property), [property]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const carouselRef = useRef(null);
  const { width } = useWindowDimensions();
  const isFavorite = favorites.some((item) => item.id === property?.id);
  const isOwner = auth.user?.id && property?.owner_id && String(auth.user.id) === String(property.owner_id);
  const canContactOwner = auth.user?.role === "tenant" && Boolean(property?.owner_id);

  useEffect(() => {
    let mounted = true;
    const propertyId = initialProperty?.id;

    if (!propertyId) {
      return () => {
        mounted = false;
      };
    }

    propertyService
      .detail(propertyId)
      .then((detailedProperty) => {
        if (mounted && detailedProperty) {
          setProperty(detailedProperty);
        }
      })
      .catch(() => {
        if (mounted) {
          setProperty(initialProperty);
        }
      });

    return () => {
      mounted = false;
    };
  }, [initialProperty?.id]);

  useEffect(() => {
    let cancelled = false;

    const loadEngagement = async () => {
      if (!property?.id) {
        return;
      }

      try {
        if (auth.user?.id && property.owner_id != null && !isOwner) {
          await propertyService.recordView(property.id, auth.user.id);
        }
      } catch {
        // Ignore view tracking errors so the detail still renders.
      }

      try {
        const stats = await propertyService.propertyStats(property.id);
        if (!cancelled) {
          setPropertyStats(stats);
        }
      } catch {
        if (!cancelled) {
          setPropertyStats(null);
        }
      }

      if (auth.user?.role === "tenant" && auth.user?.id) {
        try {
          const requests = await propertyService.userVisitRequests(auth.user.id);
          if (!cancelled) {
            setVisitRequest(
              Array.isArray(requests)
                ? requests.find((item) => String(item.property_id) === String(property.id)) || null
                : null
            );
          }
        } catch {
          if (!cancelled) {
            setVisitRequest(null);
          }
        }
      } else if (!cancelled) {
        setVisitRequest(null);
      }
    };

    loadEngagement();

    return () => {
      cancelled = true;
    };
  }, [auth.user?.id, auth.user?.role, isOwner, property?.id]);

  const goToImage = (nextIndex) => {
    if (images.length === 0) {
      return;
    }

    const boundedIndex = Math.max(0, Math.min(nextIndex, images.length - 1));
    carouselRef.current?.scrollTo?.({
      x: width * boundedIndex,
      animated: true,
    });
    setActiveImageIndex(boundedIndex);
  };

  const handleRequestVisit = async () => {
    if (!auth.user?.id || !property?.id) {
      return;
    }

    setRequestingVisit(true);
    try {
      const request = await propertyService.requestVisit(property.id, auth.user.id);
      setVisitRequest(request);
      const stats = await propertyService.propertyStats(property.id);
      setPropertyStats(stats);
      Alert.alert("Solicitud enviada", "El propietario ya recibió tu pedido de visita.");
    } catch {
      Alert.alert("Error", "No pudimos enviar la solicitud de visita.");
    } finally {
      setRequestingVisit(false);
    }
  };

  if (!property) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Propiedad no encontrada</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader
        navigation={navigation}
        leftIcon="back"
        style={{ paddingHorizontal: 18 }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.image}>
          {images.length > 0 ? (
            <>
              <ScrollView
                ref={carouselRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                nestedScrollEnabled
                onMomentumScrollEnd={(event) => {
                  const nextIndex = Math.round(
                    event.nativeEvent.contentOffset.x / event.nativeEvent.layoutMeasurement.width
                  );
                  setActiveImageIndex(nextIndex);
                }}
              >
                {images.map((item, index) => (
                  <View key={`${item.slice(0, 24)}-${index}`} style={[styles.carouselSlide, { width }]}>
                    <Image source={{ uri: item }} style={styles.imageContent} resizeMode="cover" />
                  </View>
                ))}
              </ScrollView>

              {images.length > 1 ? (
                <View style={styles.dots}>
                  {images.map((_, index) => (
                    <View
                      key={`dot-${index}`}
                      style={[
                        styles.dot,
                        index === activeImageIndex && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              ) : null}

              {images.length > 1 ? (
                <>
                  <TouchableOpacity
                    style={[styles.carouselArrow, styles.carouselArrowLeft]}
                    onPress={() => goToImage(activeImageIndex - 1)}
                    disabled={activeImageIndex === 0}
                  >
                    <ChevronLeft
                      color={activeImageIndex === 0 ? "rgba(255,255,255,0.35)" : colors.white}
                      size={22}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.carouselArrow, styles.carouselArrowRight]}
                    onPress={() => goToImage(activeImageIndex + 1)}
                    disabled={activeImageIndex === images.length - 1}
                  >
                    <ChevronRight
                      color={
                        activeImageIndex === images.length - 1
                          ? "rgba(255,255,255,0.35)"
                          : colors.white
                      }
                      size={22}
                    />
                  </TouchableOpacity>
                </>
              ) : null}
            </>
          ) : null}

        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{property.title}</Text>

        <View style={styles.locationRow}>
          <MapPin color={colors.muted} size={16} />
          <Text style={styles.location}>{property.location}</Text>
        </View>

        <Text style={styles.price}>{formatCurrency(property.price)} /mes</Text>

        <View style={styles.features}>
          <Feature icon={<Bed />} text={`${property.rooms} Amb.`} />
          <Feature icon={<Bath />} text={`${property.bathrooms} Baño`} />
          <Feature icon={<Ruler />} text={`${property.area} m²`} />
        </View>

        <Text style={styles.sectionTitle}>Descripción</Text>
        <Text style={styles.description}>{property.description}</Text>

        <View style={styles.engagementCard}>
          <Text style={styles.engagementTitle}>Actividad de la publicación</Text>
          <View style={styles.engagementRow}>
            <StatBox label="Vistas" value={propertyStats?.views_count ?? 0} />
            <StatBox label="Solicitudes" value={propertyStats?.requests_count ?? 0} />
            <StatBox label="Aceptadas" value={propertyStats?.accepted_count ?? 0} />
          </View>
          {!isOwner && auth.user?.role === "tenant" ? (
            <View style={styles.visitStatusBox}>
              <Text style={styles.visitStatusLabel}>Tu solicitud</Text>
              <Text style={styles.visitStatusValue}>
                {visitRequest ? visitStatusLabel(visitRequest.status) : "Todavía no pediste visita"}
              </Text>
              <Text style={styles.visitStatusHint}>
                {visitRequest
                  ? "El propietario verá tu solicitud en sus notificaciones."
                  : "Podés pedir una visita para que el propietario te contacte."}
              </Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.button, isFavorite && styles.buttonAlt]}
          onPress={() => toggleFavorite(property)}
        >
          <Heart color={colors.white} size={18} />
          <Text style={styles.buttonText}>
            {isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
          </Text>
        </TouchableOpacity>

        {!isOwner && auth.user?.role === "tenant" ? (
          <TouchableOpacity
            style={[styles.secondaryButton, (visitRequest || requestingVisit) && styles.disabledButton]}
            onPress={handleRequestVisit}
            disabled={Boolean(visitRequest) || requestingVisit}
          >
            <Text style={styles.secondaryButtonText}>
              {visitRequest
                ? `Visita ${visitStatusLabel(visitRequest.status).toLowerCase()}`
                : requestingVisit
                ? "Enviando solicitud..."
                : "Solicitar visita"}
            </Text>
          </TouchableOpacity>
        ) : null}

          {canContactOwner ? (
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() =>
                navigation.navigate("Chat", {
                  property,
                  recipientId: property.owner_id,
                  recipientName: "Propietario",
                })
              }
            >
              <Text style={styles.secondaryButtonText}>Contactar propietario</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>

      <BottomNav navigation={navigation} />
    </View>
  );
}

function BottomNav({ navigation }) {
  const tabs = [
    { label: "Inicio", icon: Home, route: "Inicio" },
    { label: "Buscar", icon: Search, route: "Buscar" },
    { label: "Guardados", icon: HeartTab, route: "Guardados" },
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

function Feature({ icon, text }) {
  return (
    <View style={styles.feature}>
      {React.cloneElement(icon, { color: colors.dark, size: 22 })}
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

function visitStatusLabel(status) {
  if (status === "accepted") return "Aceptada";
  if (status === "rejected") return "Rechazada";
  return "Pendiente";
}

function StatBox({ label, value }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  image: {
    height: 320,
    backgroundColor: "#DDE8FF",
    overflow: "hidden",
  },
  imageContent: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  carouselSlide: {
    height: 320,
    overflow: "hidden",
  },
  content: {
    padding: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.dark,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
  },
  location: {
    color: colors.muted,
  },
  price: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 18,
  },
  features: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 24,
  },
  feature: {
    alignItems: "center",
  },
  featureText: {
    marginTop: 6,
    color: colors.text,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 8,
  },
  description: {
    color: colors.muted,
    lineHeight: 22,
  },
  engagementCard: {
    marginTop: 18,
    backgroundColor: colors.background,
    borderRadius: 18,
    padding: 16,
  },
  engagementTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 12,
  },
  engagementRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  statValue: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: "800",
  },
  statLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3,
  },
  visitStatusBox: {
    marginTop: 14,
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  visitStatusLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  visitStatusValue: {
    color: colors.dark,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 4,
  },
  visitStatusHint: {
    color: colors.muted,
    marginTop: 6,
    lineHeight: 20,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 34,
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  buttonAlt: {
    backgroundColor: colors.danger,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 16,
  },
  secondaryButton: {
    marginTop: 12,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  dots: {
    position: "absolute",
    bottom: 18,
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  dotActive: {
    backgroundColor: colors.white,
    width: 18,
  },
  carouselArrow: {
    position: "absolute",
    top: "50%",
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(17, 24, 39, 0.45)",
  },
  carouselArrowLeft: {
    left: 14,
  },
  carouselArrowRight: {
    right: 14,
  },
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

function getPropertyImages(property) {
  const fromPrimary = property?.image ? [property.image] : [];
  const fromRelation = Array.isArray(property?.images)
    ? property.images.map((item) => item?.url).filter(Boolean)
    : [];

  return [...new Set([...fromPrimary, ...fromRelation])];
}
