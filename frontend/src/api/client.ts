import axios, { AxiosError } from "axios";

export const TOKEN_STORAGE_KEY = "siskanri_token";
export const DEMO_EMAIL_STORAGE_KEY = "siskanri_demo_email";
export const AVATAR_STORAGE_KEY = "siskanri_avatar_id";

const configuredBase = import.meta.env.VITE_API_BASE as string | undefined;

export const apiClient = axios.create({
  baseURL: configuredBase ? `${configuredBase.replace(/\/$/, "")}/api/v1` : "/api/v1",
  timeout: 30000
});

export const rootClient = axios.create({
  baseURL: configuredBase ? configuredBase.replace(/\/$/, "") : "",
  timeout: 10000
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = (error.response?.data as { detail?: unknown; message?: string } | undefined)
      ?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d) => (typeof d === "object" && d && "msg" in d ? String(d.msg) : String(d)))
        .join(", ");
    }
    const msg = (error.response?.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
    if (error.message) return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Request failed. Check FastAPI connection.";
}
