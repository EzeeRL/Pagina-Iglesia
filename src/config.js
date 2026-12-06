// Configuración global del frontend.
// En desarrollo (npm run dev) apunta al backend local.
// En producción (build) apunta al backend en Vercel.
//
// Vite expone import.meta.env.DEV que es true en dev y false en build de producción.

export const API_URL = import.meta.env.DEV
  ? "http://localhost:3001"
  : "https://vtl-back.vercel.app";

// Clave del localStorage donde guardamos el token JWT del admin
export const TOKEN_KEY = "organizador_token";
