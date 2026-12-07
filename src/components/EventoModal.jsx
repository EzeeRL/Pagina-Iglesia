import { useState, useEffect } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { API_URL } from "../config";
import { authFetch } from "../lib/authFetch";
import EventoTabs from "./EventoTabs";
import "./EventoModal.css";

function EventoModal({
  modo,
  evento,
  fechaInicial,
  gruposDisponibles,
  equipoDisponible,
  estaLogueado,
  onCerrar,
  onGuardado,
}) {
  const [titulo, setTitulo] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [director, setDirector] = useState("");

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const [archivosDelEvento, setArchivosDelEvento] = useState([]);
  const [subiendoArchivo, setSubiendoArchivo] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [misTokens, setMisTokens] = useState(() => {
    const guardados = localStorage.getItem("mis_tokens_asignaciones");
    return guardados ? JSON.parse(guardados) : {};
  });

  useEffect(() => {
    if (modo === "crear") {
      setTitulo("");
      setFecha(fechaInicial ? format(fechaInicial, "yyyy-MM-dd") : "");
      setHora("");
      setDirector("");
      setArchivosDelEvento([]);
    } else if (evento) {
      setTitulo(evento.titulo || "");
      setFecha(evento.fecha || "");
      setHora(evento.hora || "");
      setDirector(evento.director || "");
      setArchivosDelEvento(evento.archivos || []);
    }
  }, [modo, evento, fechaInicial]);

  const handleGuardarGeneral = async () => {
    if (!titulo.trim()) return setError("El título es obligatorio.");
    if (!fecha) return setError("La fecha es obligatoria.");

    setCargando(true);
    try {
      const esCrear = modo === "crear";
      const url = esCrear
        ? `${API_URL}/api/organizador/eventos`
        : `${API_URL}/api/organizador/eventos/${evento.id}`;
      const metodo = esCrear ? "POST" : "PUT";

      const response = await authFetch(url, {
        method: metodo,
        body: JSON.stringify({
          titulo,
          fecha,
          hora: hora || null,
          director: director || null,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);
      onGuardado();
    } catch (err) {
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  // NUEVA FUNCIÓN: Eliminar Evento
  const handleEliminarEvento = async () => {
    if (
      !window.confirm(
        "¿Estás seguro que querés eliminar esta reunión? Esta acción no se puede deshacer.",
      )
    )
      return;

    setCargando(true);
    setError(null);
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}`,
        {
          method: "DELETE",
        },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);
      onGuardado(); // Cierra el modal y recarga el calendario
    } catch (err) {
      setError(err.message || "Error al eliminar el evento.");
      setCargando(false);
    }
  };

  const handleGuardarParcial = async (data) => {
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}`,
        {
          method: "PUT",
          body: JSON.stringify(data),
        },
      );
      const resData = await response.json();
      if (!response.ok || !resData.ok) throw new Error(resData.error);

      const getRes = await fetch(
        `${API_URL}/api/organizador/eventos/${evento.id}`,
      );
      const getData = await getRes.json();
      if (getData.ok) {
        onGuardado(true, getData.data);
      }
      return getData.data;
    } catch (err) {
      setError(err.message || "Error al guardar cambios.");
      return null;
    }
  };

  const procesarSubidaArchivo = async (file) => {
    if (!file) return;
    setSubiendoArchivo(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "vtl_archivos");

    try {
      const cloudRes = await fetch(
        "https://api.cloudinary.com/v1_1/dwlu36hmn/auto/upload",
        {
          method: "POST",
          body: formData,
        },
      );
      const cloudData = await cloudRes.json();
      if (!cloudRes.ok)
        throw new Error(cloudData.error?.message || "Error Cloudinary");

      const response = await fetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/archivos`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombreOriginal: file.name,
            url: cloudData.secure_url,
            tipo: file.type.includes("pdf")
              ? "pdf"
              : file.type.includes("audio")
                ? "audio"
                : "imagen",
          }),
        },
      );

      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);

      setArchivosDelEvento((prev) => [...prev, data.data]);
    } catch (err) {
      setError(err.message || "Error al subir.");
    } finally {
      setSubiendoArchivo(false);
      setIsDragging(false);
    }
  };

  const handleEliminarArchivo = async (id) => {
    if (!window.confirm("¿Eliminar archivo?")) return;
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/archivos/${id}`,
        { method: "DELETE" },
      );
      if (!response.ok) throw new Error("Error al eliminar");
      setArchivosDelEvento((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      procesarSubidaArchivo(e.dataTransfer.files[0]);
    }
  };

  const handleAnotarse = async (eventoPuestoId, nombrePersona) => {
    if (!nombrePersona.trim()) return;
    try {
      const response = await fetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos/${eventoPuestoId}/asignaciones`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombrePersona }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);

      const nuevosTokens = {
        ...misTokens,
        [data.data.id]: data.data.tokenAsignacion,
      };
      setMisTokens(nuevosTokens);
      localStorage.setItem(
        "mis_tokens_asignaciones",
        JSON.stringify(nuevosTokens),
      );
      onGuardado(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBorrarAsignacion = async (asignacionId) => {
    if (!window.confirm("¿Borrar asignación?")) return;
    try {
      const url = estaLogueado
        ? `${API_URL}/api/organizador/asignaciones/${asignacionId}`
        : `${API_URL}/api/organizador/asignaciones/${asignacionId}?token=${misTokens[asignacionId] || ""}`;

      const response = estaLogueado
        ? await authFetch(url, { method: "DELETE" })
        : await fetch(url, { method: "DELETE" });
      if (!response.ok) throw new Error("Error al borrar");

      if (!estaLogueado) {
        const nuevosTokens = { ...misTokens };
        delete nuevosTokens[asignacionId];
        setMisTokens(nuevosTokens);
        localStorage.setItem(
          "mis_tokens_asignaciones",
          JSON.stringify(nuevosTokens),
        );
      }
      onGuardado(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleQuitarPuesto = async (eventoPuestoId) => {
    if (!window.confirm("¿Quitar puesto?")) return;
    try {
      await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos/${eventoPuestoId}`,
        { method: "DELETE" },
      );
      onGuardado(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleActualizarObligatorio = async (eventoPuestoId, nuevoEstado) => {
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos/${eventoPuestoId}`,
        {
          method: "PUT",
          body: JSON.stringify({ esObligatorio: nuevoEstado }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);
      onGuardado(true);
    } catch (err) {
      setError(err.message || "Error al actualizar el puesto.");
    }
  };

  const handleAgregarPuesto = async (puestoId, esObligatorio) => {
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos`,
        {
          method: "POST",
          body: JSON.stringify({ puestoId, esObligatorio }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);
      onGuardado(true);
      return true;
    } catch (err) {
      setError(err.message || "Error al agregar el puesto.");
      return false;
    }
  };

  const puedeEditar = estaLogueado;
  const fechaFormateada = fecha
    ? format(new Date(fecha + "T12:00:00"), "EEEE d 'de' MMMM 'de' yyyy", {
        locale: es,
      })
    : "";

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-contenedor" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-cerrar-btn"
          onClick={onCerrar}
          aria-label="Cerrar"
        >
          ✕
        </button>

        {puedeEditar ? (
          <div className="modal-seccion">
            <h2 className="modal-titulo">
              {modo === "crear" ? "Nuevo Evento" : "Editar Evento"}
            </h2>
            {error && <div className="modal-error">{error}</div>}

            <label className="modal-label">Título del Evento</label>
            <input
              type="text"
              className="modal-input"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />

            <div className="modal-fila">
              <div className="modal-col">
                <label className="modal-label">Fecha</label>
                <input
                  type="date"
                  className="modal-input"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                />
              </div>
              <div className="modal-col">
                <label className="modal-label">Hora</label>
                <input
                  type="time"
                  className="modal-input"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                />
              </div>
            </div>

            <label className="modal-label">Director de la Reunión</label>
            <input
              type="text"
              className="modal-input"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
            />

            <div className="modal-botones">
              <button
                className="modal-btn-guardar"
                onClick={handleGuardarGeneral}
                disabled={cargando}
              >
                {cargando
                  ? "Guardando..."
                  : modo === "crear"
                    ? "Crear evento"
                    : "Guardar Información"}
              </button>

              {/* NUEVO BOTÓN DE ELIMINAR (Solo se muestra si no estamos creando uno nuevo) */}
              {modo === "editar" && (
                <button
                  className="modal-btn-eliminar"
                  onClick={handleEliminarEvento}
                  disabled={cargando}
                >
                  Eliminar reunión
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="modal-seccion user-header">
            {error && <div className="modal-error">{error}</div>}

            <h2 className="header-titulo">{titulo}</h2>

            <div className="header-meta">
              <span className="meta-item">
                📅 <b>{fechaFormateada}</b> {hora && `a las ${hora}hs`}
              </span>
              {director && (
                <span className="meta-item">
                  👤 Dirige: <b>{director}</b>
                </span>
              )}
            </div>
          </div>
        )}

        {modo !== "crear" && evento && (
          <EventoTabs
            evento={evento}
            puedeEditar={puedeEditar}
            archivosDelEvento={archivosDelEvento}
            onGuardarEvento={handleGuardarParcial}
            onSubirArchivo={procesarSubidaArchivo}
            onEliminarArchivo={handleEliminarArchivo}
            isDragging={isDragging}
            setIsDragging={setIsDragging}
            handleDragOver={handleDragOver}
            handleDragLeave={handleDragLeave}
            handleDrop={handleDrop}
            subiendoArchivo={subiendoArchivo}
            misTokens={misTokens}
            handleAnotarse={handleAnotarse}
            handleBorrarAsignacion={handleBorrarAsignacion}
            handleQuitarPuesto={handleQuitarPuesto}
            handleActualizarObligatorio={handleActualizarObligatorio}
            handleAgregarPuesto={handleAgregarPuesto}
            gruposDisponibles={gruposDisponibles}
            equipoDisponible={equipoDisponible}
          />
        )}
      </div>
    </div>
  );
}

export default EventoModal;
