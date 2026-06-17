import { api } from "./api";

export const authService = {
  async login(email, password) {
    return api.post("/users/login", { email, password });
  },
  async register(payload) {
    return api.post("/users/register", payload);
  },
  async updateProfile(userId, payload) {
    return api.patch(`/users/${userId}`, payload);
  },
  async changePassword(userId, payload) {
    return api.put(`/users/${userId}/password`, payload);
  },
  async logout() {
    return true;
  }
};
