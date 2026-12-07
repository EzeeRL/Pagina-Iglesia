import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./organizador.css";

import Calendario from "../components/Calendario.jsx";
import EventoModal from "../components/EventoModal.jsx";
import GrupoAdmin from "../components/GrupoAdmin.jsx";
import { API_URL, TOKEN_KEY } from "../config";

function Organizador() {
  const navigate = useNavigate();

  const [eventos, setEventos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [estaLogueado, setEstaLogueado] = useState(false);
  const [mostrarAdmin, setMostrarAdmin] = useState(false);

  const [modalEstado, setModalEstado] = useState(null);

  const verificarSesion = () => {
    const token = localStorage.getItem(TOKEN_KEY);
    setEstaLogueado(!!token);
  };

  const cargarDatos = async () => {
    setError(null);
    try {
      const [resEventos, resGrupos] = await Promise.all([
        fetch(`${API_URL}/api/organizador/eventos`),
        fetch(`${API_URL}/api/organizador/grupos`),
      ]);

      const dataEventos = await resEventos.json();
      const dataGrupos = await resGrupos.json();

      if (!resEventos.ok || !dataEventos.ok) {
        setError(dataEventos.error || "No se pudieron cargar los eventos.");
      } else {
        setEventos(dataEventos.data || []);
      }

      if (!resGrupos.ok || !dataGrupos.ok) {
        setError(
          (prev) =>
            prev || dataGrupos.error || "No se pudieron cargar los grupos.",
        );
      } else {
        setGrupos(dataGrupos.data || []);
      }
    } catch (err) {
      console.error("Error cargando datos:", err);
      setError("Error de conexión con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    verificarSesion();
    cargarDatos();
  }, []);

  useEffect(() => {
    const onFocus = () => {
      cargarDatos();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const handleDiaClick = (fecha) => {
    if (!estaLogueado) return;
    setModalEstado({ modo: "crear", fechaInicial: fecha });
  };

  const handleEventoClick = (evento) => {
    setModalEstado({
      modo: estaLogueado ? "editar" : "ver",
      evento,
    });
  };

  const handleCerrarModal = () => {
    setModalEstado(null);
  };

  const handleGuardado = (soloRecargar = false) => {
    if (soloRecargar) {
      cargarDatos().then(() => {
        if (modalEstado && modalEstado.evento) {
          fetch(`${API_URL}/api/organizador/eventos/${modalEstado.evento.id}`)
            .then((r) => r.json())
            .then((d) => {
              if (d.ok) {
                setModalEstado((prev) =>
                  prev ? { ...prev, evento: d.data } : prev,
                );
              }
            })
            .catch((e) => console.error("Error refrescando evento:", e));
        }
      });
    } else {
      setModalEstado(null);
      cargarDatos();
    }
  };

  const handleCerrarSesion = () => {
    localStorage.removeItem(TOKEN_KEY);
    setEstaLogueado(false);
    setMostrarAdmin(false);
    navigate("/OrganizadorLogin");
  };

  const handleIrALogin = () => {
    navigate("/OrganizadorLogin");
  };

  return (
    <div className="organizador-page">
      <div className="organizador-header">
        <span className="subtitle">CALENDARIO DE LA IGLESIA</span>
        <h1 className="titulo-organizador">Nuestras Reuniones</h1>

        {/* Mensaje sutil movido aquí arriba */}
        {!estaLogueado && (
          <p className="organizador-hint">
            Hacé clic en un evento para ver los puestos disponibles y anotarte.
          </p>
        )}
      </div>

      <main className="container-organizador">
        <div className="organizador-botones-superiores">
          {!estaLogueado && (
            <button
              className="btn-primary-organizador"
              onClick={handleIrALogin}
            >
              Acceso Administrador
            </button>
          )}

          {estaLogueado && (
            <>
              <button
                className="btn-secondary-organizador"
                onClick={() => setMostrarAdmin((v) => !v)}
              >
                {mostrarAdmin
                  ? "Ocultar administración"
                  : "Administrar grupos y puestos"}
              </button>
              <button
                className="btn-primary-organizador"
                onClick={() =>
                  setModalEstado({ modo: "crear", fechaInicial: new Date() })
                }
              >
                + Nueva Reunión
              </button>
            </>
          )}
        </div>

        {error && <div className="organizador-error">{error}</div>}

        {cargando ? (
          <p className="organizador-cargando">Cargando calendario...</p>
        ) : (
          <>
            {mostrarAdmin && estaLogueado && (
              <GrupoAdmin
                grupos={grupos}
                onCambio={cargarDatos}
                estaLogueado={estaLogueado}
                onCerrarSesion={handleCerrarSesion}
              />
            )}

            <Calendario
              eventos={eventos}
              onDiaClick={handleDiaClick}
              onEventoClick={handleEventoClick}
            />
          </>
        )}
      </main>

      {modalEstado && (
        <EventoModal
          modo={modalEstado.modo}
          evento={modalEstado.evento}
          fechaInicial={modalEstado.fechaInicial}
          gruposDisponibles={grupos}
          estaLogueado={estaLogueado}
          onCerrar={handleCerrarModal}
          onGuardado={handleGuardado}
        />
      )}
    </div>
  );
}

export default Organizador;
