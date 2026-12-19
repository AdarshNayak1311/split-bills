import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  // A sleeping Render free service can take about a minute to wake up.
  timeout: import.meta.env.PROD ? 90000 : 12000,
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && config.url !== "/auth/login")
    config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config.url !== "/auth/login" &&
      error.config.headers.Authorization ===
        "Bearer " + localStorage.getItem("token")
    ) {
      window.dispatchEvent(new Event("expired"));
    }
    return Promise.reject(error);
  },
);
export function message(error) {
  if (axios.isAxiosError(error))
    return (
      error.response?.data?.message ||
      "Unable to reach the server. Check your connection and refresh before retrying."
    );
  return error.message;
}
