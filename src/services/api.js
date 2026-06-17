const DEFAULT_API_URL = "http://127.0.0.1:9010";
const STORAGE_KEY = "inmogo_api_url";

let resolvedBaseUrl = null;

function getEnvApiUrl() {
  return (
    process.env.EXPO_PUBLIC_API_URL ||
    (typeof window !== "undefined" ? window.__INMOGO_API_URL__ : null) ||
    null
  );
}

function getStoredApiUrl() {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }

  return window.localStorage.getItem(STORAGE_KEY);
}

function setStoredApiUrl(url) {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, url);
}

function normalizeUrl(url) {
  return String(url || "").trim().replace(/\/$/, "");
}

async function resolveBaseUrl() {
  if (resolvedBaseUrl) {
    return resolvedBaseUrl;
  }

  const candidates = [getEnvApiUrl(), getStoredApiUrl(), DEFAULT_API_URL]
    .map(normalizeUrl)
    .filter(Boolean);

  resolvedBaseUrl = candidates[0] || DEFAULT_API_URL;
  setStoredApiUrl(resolvedBaseUrl);
  return resolvedBaseUrl;
}

async function request(path, options = {}) {
  const baseUrl = await resolveBaseUrl();
  return performRequest(baseUrl, path, options);
}

async function performRequest(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "detail" in payload
        ? payload.detail
        : "Request failed";
    throw new Error(message);
  }

  return payload;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) =>
    request(path, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  put: (path, body) =>
    request(path, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  patch: (path, body) =>
    request(path, {
      method: "PATCH",
      body: body == null ? undefined : JSON.stringify(body),
    }),
  delete: (path) =>
    request(path, {
      method: "DELETE",
    }),
};

export { resolveBaseUrl, request };
