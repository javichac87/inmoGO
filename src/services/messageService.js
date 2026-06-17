import { api } from "./api";

export const messageService = {
  async list(userId) {
    return userId ? messageService.listUserMessages(userId) : messageService.listAll();
  },

  async listAll() {
    return api.get("/messages");
  },

  async listUserMessages(userId) {
    return api.get(`/users/${userId}/messages`);
  },

  async listPropertyMessages(propertyId) {
    return api.get(`/properties/${propertyId}/messages`);
  },

  async sendMessage(payload) {
    return api.post("/messages", payload);
  },

  async deleteThread(userId, otherUserId, propertyId = null) {
    const params = new URLSearchParams({
      user_id: String(userId),
      other_user_id: String(otherUserId),
    });

    if (propertyId !== null && propertyId !== undefined) {
      params.set("property_id", String(propertyId));
    }

    return api.delete(`/messages/thread?${params.toString()}`);
  },
};
