import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MessageCircle, Trash2 } from "lucide-react-native";
import { RectButton, Swipeable } from "react-native-gesture-handler";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useAuth } from "../hooks/useAuth";
import { messageService } from "../services/messageService";

export default function MessagesScreen({ navigation }) {
  const auth = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    if (!auth.user?.id) {
      setMessages([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await messageService.listUserMessages(auth.user.id);
      setMessages(Array.isArray(response) ? response : []);
    } catch (err) {
      setError(err.message || "No se pudieron cargar los mensajes");
    } finally {
      setLoading(false);
    }
  }, [auth.user?.id]);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      if (!mounted) {
        return;
      }
      await loadMessages();
    };

    run();

    return () => {
      mounted = false;
    };
  }, [loadMessages]);

  const threads = useMemo(() => {
    const map = new Map();

    messages.forEach((item) => {
      const otherId = item.sender_id === auth.user?.id ? item.recipient_id : item.sender_id;
      const otherName = item.sender_id === auth.user?.id ? item.recipient_name : item.sender_name;
      const key = `${item.property_id ?? "general"}-${otherId}`;
      const existing = map.get(key);

      const thread = {
        key,
        property: item.property_id
          ? {
              id: item.property_id,
              title: item.property_title,
              location: item.property_location,
            }
          : null,
        otherId,
        otherName,
        lastMessage: item.body,
        lastMessageId: item.id,
      };

      if (!existing || thread.lastMessageId > existing.lastMessageId) {
        map.set(key, thread);
      }
    });

    return Array.from(map.values()).sort((a, b) => b.lastMessageId - a.lastMessageId);
  }, [messages, auth.user?.id]);

  const openChat = (thread) => {
    navigation.navigate("Chat", {
      property: thread.property,
      recipientId: thread.otherId,
      recipientName: thread.otherName,
    });
  };

  const deleteThread = async (thread) => {
    Alert.alert(
      "Eliminar conversación",
      "¿Querés borrar este hilo de mensajes? Se eliminará toda la conversación.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await messageService.deleteThread(
                auth.user.id,
                thread.otherId,
                thread.property?.id ?? null
              );
              await loadMessages();
            } catch (err) {
              Alert.alert("Error", err.message || "No se pudo eliminar la conversación");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader navigation={navigation} />

      <View style={styles.body}>
        <Text style={styles.title}>Mensajes</Text>
        <Text style={styles.subtitle}>
          {auth.user?.role === "owner"
            ? "Consultas y conversaciones sobre tus inmuebles"
            : "Consultas y conversaciones con propietarios"}
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>{error}</Text>
          </View>
        ) : threads.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>Todavía no hay conversaciones</Text>
            <Text style={styles.emptySubtitle}>
              Cuando un inquilino consulte un inmueble, aparecerá acá.
            </Text>
          </View>
        ) : (
          <FlatList
            data={threads}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => (
              <ThreadItem
                thread={item}
                onPress={() => openChat(item)}
                onDelete={() => deleteThread(item)}
              />
            )}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </View>
  );
}

function ThreadItem({ thread, onPress, onDelete }) {
  return (
    <Swipeable
      overshootRight={false}
      rightThreshold={40}
      renderRightActions={() => (
        <View style={styles.swipeActionWrap}>
          <RectButton style={styles.swipeDeleteButton} onPress={onDelete}>
            <Trash2 color={colors.white} size={18} />
            <Text style={styles.swipeDeleteText}>Eliminar</Text>
          </RectButton>
        </View>
      )}
    >
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
        <View style={styles.avatar}>
          <MessageCircle color={colors.primary} size={22} />
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{thread.otherName}</Text>

          {thread.property ? <Text style={styles.property}>{thread.property.title}</Text> : null}
          {thread.property?.location ? (
            <Text style={styles.location}>{thread.property.location}</Text>
          ) : null}
          <Text style={styles.message} numberOfLines={2}>
            {thread.lastMessage}
          </Text>
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  body: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 18,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.dark,
  },
  subtitle: {
    color: colors.muted,
    marginBottom: 20,
    marginTop: 6,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#DDE8FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.dark,
  },
  property: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "700",
    marginTop: 4,
  },
  location: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  message: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 6,
    lineHeight: 18,
  },
  swipeActionWrap: {
    marginBottom: 14,
    marginLeft: 10,
    alignSelf: "stretch",
  },
  swipeDeleteButton: {
    width: 112,
    flex: 1,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.danger,
    flexDirection: "column",
    gap: 4,
  },
  swipeDeleteText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.dark,
    textAlign: "center",
  },
  emptySubtitle: {
    marginTop: 6,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
  },
});
