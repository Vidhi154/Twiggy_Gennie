import axios from "axios";

export const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export const publicApi = axios.create({
  baseURL: API_BASE
});

export function createApi(token) {
  return axios.create({
    baseURL: API_BASE,
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export async function fetchProfile(token) {
  const response = await createApi(token).get("/api/profile/me");
  return response.data;
}