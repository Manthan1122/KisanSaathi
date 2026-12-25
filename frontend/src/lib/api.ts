const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const API_BASE_URL =
  (configuredApiUrl || "https://kisansaathi-ejyu.onrender.com").replace(
    /\/+$/,
    "",
  );

export function apiUrl(path = ""): string {
  if (/^https?:\/\//i.test(path)) return path;

  const normalizedPath = path.replace(/^\/+/, "");
  return normalizedPath ? `${API_BASE_URL}/${normalizedPath}` : API_BASE_URL;
}

export function apiFetch(path = "", init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(path), init);
}
