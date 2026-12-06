import { useState, useEffect } from "react";
import { API_URL } from "../config";
import { authFetch } from "../lib/authFetch";
import "./GrupoAdmin.css";

function GrupoAdmin({ grupos, onCambio, estaLogueado, onCerrarSesion }) {
  const [nuevoGrupo, setNuevoGrupo] = useState("");
  const [nuevoPuestoPorGrupo, setNuevoPuestoPorGrupo] = useState({});

  // Estados para edición en línea de puestos
  const [editandoPuestoId, setEditandoPuestoId] = useState(null);
  const [nombreEditado, setNombreEditado] = useState("");

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
  }, [grupos]);

  const handleCrearGrupo = async () => {
    if (!nuevoGrupo.trim()) {
      setError("Escribí un nombre para el grupo.");
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const response = await authFetch(`${API_URL}/api/organizador/grupos`, {
        method: "POST",
        body: JSON.stringify({ nombre: nuevoGrupo.trim(), orden: 0 }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error || "No se pudo crear el grupo.");
        setCargando(false);
        return;
      }

      setNuevoGrupo("");
      setCargando(false);
      onCambio();
    } catch (err) {
      console.error("Error creando grupo:", err);
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleEliminarGrupo = async (id, nombre) => {
    if (
      !window.confirm(
        `¿Eliminar el grupo "${nombre}"? Sus puestos también quedarán inactivos. Los eventos pasados no se pierden.`,
      )
    ) {
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/grupos/${id}`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error || "No se pudo eliminar el grupo.");
        setCargando(false);
        return;
      }

      setCargando(false);
      onCambio();
    } catch (err) {
      console.error("Error eliminando grupo:", err);
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleCrearPuesto = async (grupoId) => {
    const nombrePuesto = (nuevoPuestoPorGrupo[grupoId] || "").trim();

    if (!nombrePuesto) {
      setError("Escribí un nombre para el puesto.");
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const response = await authFetch(`${API_URL}/api/organizador/puestos`, {
        method: "POST",
        body: JSON.stringify({ nombre: nombrePuesto, grupoId }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error || "No se pudo crear el puesto.");
        setCargando(false);
        return;
      }

      setNuevoPuestoPorGrupo((prev) => ({ ...prev, [grupoId]: "" }));
      setCargando(false);
      onCambio();
    } catch (err) {
      console.error("Error creando puesto:", err);
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleIniciarEdicion = (puesto) => {
    setEditandoPuestoId(puesto.id);
    setNombreEditado(puesto.nombre);
  };

  const handleCancelarEdicion = () => {
    setEditandoPuestoId(null);
    setNombreEditado("");
  };

  const handleGuardarEdicion = async (puestoId) => {
    if (!nombreEditado.trim()) {
      setError("El nombre no puede estar vacío.");
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/puestos/${puestoId}`,
        {
          method: "PUT",
          body: JSON.stringify({ nombre: nombreEditado.trim() }),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error || "No se pudo editar el puesto.");
        setCargando(false);
        return;
      }

      setEditandoPuestoId(null);
      setNombreEditado("");
      setCargando(false);
      onCambio();
    } catch (err) {
      console.error("Error editando puesto:", err);
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleEliminarPuesto = async (puestoId, nombre) => {
    if (
      !window.confirm(
        `¿Eliminar el puesto "${nombre}"? Los eventos pasados no se pierden, pero no se podrá asignar en nuevos eventos.`,
      )
    ) {
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/puestos/${puestoId}`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.error || "No se pudo eliminar el puesto.");
        setCargando(false);
        return;
      }

      setCargando(false);
      onCambio();
    } catch (err) {
      console.error("Error eliminando puesto:", err);
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  return (
    <div className="grupoadmin-wrapper">
      <div className="grupoadmin-header">
        <h2 className="grupoadmin-titulo">Administrar Grupos y Puestos</h2>
        {estaLogueado && (
          <button
            className="grupoadmin-btn-logout"
            onClick={onCerrarSesion}
            title="Cerrar sesión"
          >
            Cerrar sesión
          </button>
        )}
      </div>

      {error && <div className="grupoadmin-error">{error}</div>}

      {/* Crear nuevo grupo */}
      <div className="grupoadmin-crear-grupo">
        <label className="grupoadmin-label">Crear nuevo grupo</label>
        <div className="grupoadmin-input-fila">
          <input
            type="text"
            className="grupoadmin-input"
            placeholder="Ej: Protocolo, Cocina..."
            value={nuevoGrupo}
            onChange={(e) => setNuevoGrupo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCrearGrupo();
            }}
          />
          <button
            className="grupoadmin-btn-crear"
            onClick={handleCrearGrupo}
            disabled={cargando}
          >
            + Crear grupo
          </button>
        </div>
      </div>

      {/* Lista de grupos */}
      <div className="grupoadmin-lista-grupos">
        {grupos.length === 0 && (
          <p className="grupoadmin-vacio">
            No hay grupos creados todavía. Creá el primero arriba.
          </p>
        )}

        {grupos.map((grupo) => (
          <div key={grupo.id} className="grupoadmin-grupo">
            <div className="grupoadmin-grupo-header">
              <h3 className="grupoadmin-grupo-nombre">{grupo.nombre}</h3>
              <button
                className="grupoadmin-btn-eliminar-grupo"
                onClick={() => handleEliminarGrupo(grupo.id, grupo.nombre)}
                disabled={cargando}
              >
                Eliminar grupo
              </button>
            </div>

            {/* Puestos del grupo */}
            <ul className="grupoadmin-puestos">
              {grupo.puestos && grupo.puestos.length > 0 ? (
                grupo.puestos.map((puesto) => (
                  <li key={puesto.id} className="grupoadmin-puesto-item">
                    {editandoPuestoId === puesto.id ? (
                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          alignItems: "center",
                        }}
                      >
                        <input
                          type="text"
                          className="grupoadmin-input"
                          style={{
                            padding: "4px 8px",
                            fontSize: "14px",
                            width: "120px",
                          }}
                          value={nombreEditado}
                          onChange={(e) => setNombreEditado(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter")
                              handleGuardarEdicion(puesto.id);
                            if (e.key === "Escape") handleCancelarEdicion();
                          }}
                          autoFocus
                        />
                        <button
                          className="grupoadmin-btn-agregar-puesto"
                          style={{ padding: "4px 8px", fontSize: "12px" }}
                          onClick={() => handleGuardarEdicion(puesto.id)}
                          disabled={cargando}
                        >
                          ✓
                        </button>
                        <button
                          className="grupoadmin-btn-eliminar-puesto"
                          style={{
                            padding: "4px 8px",
                            fontSize: "12px",
                            color: "#666",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                          onClick={handleCancelarEdicion}
                          disabled={cargando}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <>
                        <span>{puesto.nombre}</span>
                        <div
                          style={{
                            display: "flex",
                            gap: "5px",
                            marginLeft: "10px",
                          }}
                        >
                          <button
                            className="grupoadmin-btn-eliminar-puesto"
                            onClick={() => handleIniciarEdicion(puesto)}
                            disabled={cargando}
                            title="Editar nombre"
                          >
                            ✎
                          </button>
                          <button
                            className="grupoadmin-btn-eliminar-puesto"
                            onClick={() =>
                              handleEliminarPuesto(puesto.id, puesto.nombre)
                            }
                            disabled={cargando}
                            title="Eliminar puesto"
                          >
                            ✕
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))
              ) : (
                <li className="grupoadmin-vacio-puestos">
                  Sin puestos todavía
                </li>
              )}
            </ul>

            {/* Crear nuevo puesto en este grupo */}
            <div className="grupoadmin-crear-puesto">
              <input
                type="text"
                className="grupoadmin-input"
                placeholder="Nombre del nuevo puesto"
                value={nuevoPuestoPorGrupo[grupo.id] || ""}
                onChange={(e) =>
                  setNuevoPuestoPorGrupo((prev) => ({
                    ...prev,
                    [grupo.id]: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCrearPuesto(grupo.id);
                }}
              />
              <button
                className="grupoadmin-btn-agregar-puesto"
                onClick={() => handleCrearPuesto(grupo.id)}
                disabled={cargando}
              >
                + Puesto
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default GrupoAdmin;
