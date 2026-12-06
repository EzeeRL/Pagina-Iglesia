import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL, TOKEN_KEY } from "../config";
import "./OrganizadorLogin.css";

function OrganizadorLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCargando(true);

    try {
      const response = await fetch(`${API_URL}/api/organizador/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error || "No se pudo iniciar sesión");
        setCargando(false);
        return;
      }

      localStorage.setItem(TOKEN_KEY, data.data.token);
      navigate("/Organizador");
    } catch (err) {
      console.error("Error en login:", err);
      setError("Error de conexión con el servidor");
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <main className="login-card">
        <h1 className="login-titulo">Acceso Organizador</h1>
        <p className="login-subtitulo">
          Ingresá tus credenciales para administrar los eventos.
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          <label className="login-label" htmlFor="login-username">
            Usuario
          </label>
          <input
            id="login-username"
            type="text"
            className="login-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />

          <label className="login-label" htmlFor="login-password">
            Contraseña
          </label>
          <input
            id="login-password"
            type="password"
            className="login-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="login-boton" disabled={cargando}>
            {cargando ? "Ingresando..." : "Ingresar"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default OrganizadorLogin;
