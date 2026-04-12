import { api } from "./api";

export async function loginUser(email, password) {
  const response = await api.post("/auth/login", {
    email: email.trim().toLowerCase(),
    password
  });
  return response.data;
}

export async function registerPassenger(name, email, password) {
  const response = await api.post("/auth/register", {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password
  });
  return response.data;
}
