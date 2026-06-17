import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Send } from "lucide-react-native";

import AppHeader from "../components/AppHeader";
import { colors } from "../theme/colors";
import { useAuth } from "../hooks/useAuth";
import { messageService } from "../services/messageService";

export default function ChatScreen({ navigation, route }) {
  const auth = useAuth();
  const property = route?.params?.property || null;
  const recipientId = route?.params?.recipientId;
  const recipientName = route?.params?.recipientName || "Contacto";
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const headerTitle = property?.title || recipientName;

  useEffect(() => {
    let mounted = true;

    const loadMessages = async () => {
      if (!auth.user?.id || !recipientId) {
        if (mounted) {
          setLoading(false);
          setMessages([]);
        }
        return;
      }

      try {
        setLoading(true);
        setError("");
        const response = property?.id
          ? await messageService.listPropertyMessages(property.id)
          : await messageService.listUserMessages(auth.user.id);

        const filtered = response.filter((item) => {
          const sameConversation =
            (item.sender_id === auth.user.id && item.recipient_id === recipientId) ||
            (item.sender_id === recipientId && item.recipient_id === auth.user.id);

          if (!sameConversation) {
            return false;
          }

          if (!property?.id) {
            return true;
          }

          return item.property_id === property.id;
        });

        if (mounted) {
          setMessages(filtered);
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || "No se pudo cargar el chat");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadMessages();

    return () => {
      mounted = false;
    };
  }, [auth.user?.id, recipientId, property?.id]);

  const title = useMemo(() => headerTitle, [headerTitle]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || !auth.user?.id || !recipientId) {
      return;
    }

    try {
      setSending(true);
      const created = await messageService.sendMessage({
        sender_id: auth.user.id,
        recipient_id: recipientId,
        property_id: property?.id ?? null,
        body,
      });
      setMessages((current) => [
        ...current,
        {
          ...created,
          sender_name: auth.user.name,
          recipient_name: recipientName,
          property_title: property?.title ?? null,
          property_location: property?.location ?? null,
        },
      ]);
      setText("");
    } catch (err) {
      setError(err.message || "No se pudo enviar el mensaje");
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <AppHeader
        navigation={navigation}
        leftIcon="back"
        showBell={false}
        style={{ paddingHorizontal: 18 }}
      />

      <View style={styles.headerText}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          {property?.location || "Conversación directa con el propietario"}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>{error}</Text>
        </View>
      ) : (
        <>
          <ScrollView style={styles.messages} contentContainerStyle={styles.messagesContent}>
            {messages.length === 0 ? (
              <View style={styles.center}>
                <Text style={styles.emptyTitle}>Empezá la conversación</Text>
                <Text style={styles.emptySubtitle}>
                  Escribí el primer mensaje para consultar esta propiedad.
                </Text>
              </View>
            ) : (
              messages.map((item) => {
                const isMine = item.sender_id === auth.user?.id;
                return (
                  <View
                    key={item.id}
                    style={[styles.bubble, isMine ? styles.mine : styles.theirs]}
                  >
                    {!isMine ? <Text style={styles.bubbleName}>{item.sender_name}</Text> : null}
                    <Text style={[styles.bubbleText, isMine && styles.bubbleTextMine]}>
                      {item.body}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              placeholder="Escribí tu mensaje..."
              placeholderTextColor={colors.muted}
              value={text}
              onChangeText={setText}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendButton, sending && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={sending}
            >
              <Send color={colors.white} size={18} />
            </TouchableOpacity>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerText: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.dark,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 2,
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 10,
  },
  bubble: {
    maxWidth: "80%",
    borderRadius: 18,
    padding: 12,
  },
  mine: {
    backgroundColor: colors.primary,
    alignSelf: "flex-end",
    borderBottomRightRadius: 6,
  },
  theirs: {
    backgroundColor: colors.white,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 6,
  },
  bubbleName: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
    marginBottom: 4,
  },
  bubbleText: {
    color: colors.text,
    lineHeight: 20,
  },
  bubbleTextMine: {
    color: colors.white,
  },
  composer: {
    flexDirection: "row",
    padding: 14,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    backgroundColor: colors.background,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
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
