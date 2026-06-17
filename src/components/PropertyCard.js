import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Heart, MapPin } from "lucide-react-native";
import { colors } from "../theme/colors";
import { formatCurrency } from "../utils/formatCurrency";

export default function PropertyCard({
  property,
  onPress,
  onToggleFavorite,
  isFavorite,
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.imagePlaceholder}>
        {getPropertyImage(property) ? (
          <Image source={{ uri: getPropertyImage(property) }} style={styles.image} />
        ) : null}
        {getPropertyImageCount(property) > 1 ? (
          <View style={styles.galleryBadge}>
            <Text style={styles.galleryBadgeText}>{getPropertyImageCount(property)} fotos</Text>
          </View>
        ) : null}
        {onToggleFavorite ? (
          <TouchableOpacity
            style={styles.heartButton}
            onPress={(event) => {
              event?.stopPropagation?.();
              onToggleFavorite();
            }}
          >
            <Heart
              color={isFavorite ? colors.danger : colors.primary}
              size={22}
              fill={isFavorite ? colors.danger : "transparent"}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{property.title}</Text>

        <View style={styles.locationRow}>
          <MapPin color={colors.muted} size={15} />
          <Text style={styles.location}>{property.location}</Text>
        </View>

        <Text style={styles.price}>{formatCurrency(property.price)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: 20,
  },
  imagePlaceholder: {
    height: 160,
    backgroundColor: "#DDE8FF",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  galleryBadge: {
    position: "absolute",
    left: 14,
    bottom: 14,
    backgroundColor: "rgba(17, 24, 39, 0.75)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  galleryBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  heartButton: {
    position: "absolute",
    right: 16,
    top: 16,
    backgroundColor: colors.white,
    borderRadius: 100,
    padding: 4,
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.dark,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  location: {
    color: colors.muted,
    fontSize: 13,
  },
  price: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 8,
  },
});

function getPropertyImage(property) {
  return property?.image || property?.images?.[0]?.url || null;
}

function getPropertyImageCount(property) {
  const primary = property?.image ? 1 : 0;
  const related = Array.isArray(property?.images) ? property.images.filter((item) => item?.url).length : 0;
  return Math.max(primary + related, 0);
}
