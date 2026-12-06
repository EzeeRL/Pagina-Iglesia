import { TOKEN_KEY } from "../config";

/**
 * Helper que envuelve fetch agregando automáticamente el header
 * Authorization: Bearer <token> si hay un token guardado en localStorage.
 *
 * Uso:
 *   const res = await authFetch(`${API_URL}/api/organizador/eventos`, {
 *     method: "POST",
 *     body: JSON.stringify({ ... }),
 *   });
 *
 * Si el token expiró (401), lo borra del localStorage y lanza un error
 * para que la UI pueda redirigir al login.
 */
export async function authFetch(url, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    // Token expirado o inválido: lo borramos
    localStorage.removeItem(TOKEN_KEY);
    throw new Error("Sesión expirada. Volvé a iniciar sesión.");
  }

  return response;
}
