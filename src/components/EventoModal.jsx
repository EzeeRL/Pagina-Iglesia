import { useState, useEffect, useMemo } from "react";
import { format } from "date-fns";
import { API_URL } from "../config";
import { authFetch } from "../lib/authFetch";
import "./EventoModal.css";

const extraerIdsYoutube = (texto) => {
  if (!texto) return [];
  const regex =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/gi;
  const matches = [...texto.matchAll(regex)];
  const ids = matches.map((m) => m[1]);
  return [...new Set(ids)];
};

function EventoModal({
  modo,
  evento,
  fechaInicial,
  gruposDisponibles,
  estaLogueado,
  onCerrar,
  onGuardado,
}) {
  const [titulo, setTitulo] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [director, setDirector] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [puestosDelEvento, setPuestosDelEvento] = useState([]);
  const [archivosDelEvento, setArchivosDelEvento] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const [subiendoArchivo, setSubiendoArchivo] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [grupoSeleccionado, setGrupoSeleccionado] = useState("");
  const [puestoSeleccionado, setPuestoSeleccionado] = useState("");
  const [esObligatorio, setEsObligatorio] = useState(false);

  const [feedbackAgregarPuesto, setFeedbackAgregarPuesto] = useState("normal");
  const [nombresEnEdicion, setNombresEnEdicion] = useState({});

  const [misTokens, setMisTokens] = useState(() => {
    const guardados = localStorage.getItem("mis_tokens_asignaciones");
    return guardados ? JSON.parse(guardados) : {};
  });

  const [filtroGrupoId, setFiltroGrupoId] = useState(null);

  useEffect(() => {
    if (modo === "crear") {
      setTitulo("");
      setFecha(fechaInicial ? format(fechaInicial, "yyyy-MM-dd") : "");
      setHora("");
      setDirector("");
      setDescripcion("");
      setPuestosDelEvento([]);
      setArchivosDelEvento([]);
    } else if (evento) {
      setTitulo(evento.titulo || "");
      setFecha(evento.fecha || "");
      setHora(evento.hora || "");
      setDirector(evento.director || "");
      setDescripcion(evento.descripcion || "");
      setPuestosDelEvento(evento.eventosPuestos || []);
      setArchivosDelEvento(evento.archivos || []);
    }
    setFiltroGrupoId(null);
    setFeedbackAgregarPuesto("normal");
  }, [modo, evento, fechaInicial]);

  const handleGuardarEvento = async () => {
    setError(null);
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
          descripcion: descripcion || null,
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

  const handleEliminarEvento = async () => {
    if (!window.confirm("¿Seguro que querés eliminar este evento?")) return;
    setCargando(true);
    setError(null);
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);
      onGuardado();
    } catch (err) {
      setError(err.message || "Error de conexión.");
      setCargando(false);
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

      if (!cloudRes.ok) {
        console.error("Respuesta de Cloudinary:", cloudData);
        throw new Error(
          cloudData.error?.message || "Error al subir a Cloudinary",
        );
      }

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

      // CORRECCIÓN: En lugar de recargar TODO el evento (que borra la descripción),
      // solo agregamos el nuevo archivo a la lista local.
      setArchivosDelEvento((prev) => [...prev, data.data]);
    } catch (err) {
      console.error("Error subiendo archivo:", err);
      setError(err.message || "Error al subir el archivo.");
    } finally {
      setSubiendoArchivo(false);
      setIsDragging(false);
    }
  };

  const handleSubirArchivoInput = (e) => {
    const file = e.target.files[0];
    procesarSubidaArchivo(file);
    e.target.value = null;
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
      const file = e.dataTransfer.files[0];
      procesarSubidaArchivo(file);
    }
  };

  const handleEliminarArchivo = async (archivoId) => {
    if (!window.confirm("¿Seguro que querés eliminar este archivo?")) return;
    setCargando(true);
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/archivos/${archivoId}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);

      // CORRECCIÓN: Filtramos el archivo borrado del estado local, sin recargar todo.
      setArchivosDelEvento((prev) => prev.filter((a) => a.id !== archivoId));
    } catch (err) {
      setError(err.message || "Error al eliminar el archivo.");
    } finally {
      setCargando(false);
    }
  };

  const handleAgregarPuesto = async () => {
    if (!puestoSeleccionado)
      return setError("Elegí un puesto antes de agregar.");
    setCargando(true);
    setError(null);
    setFeedbackAgregarPuesto("normal");

    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos`,
        {
          method: "POST",
          body: JSON.stringify({
            puestoId: parseInt(puestoSeleccionado, 10),
            esObligatorio,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);

      setFeedbackAgregarPuesto("exito");
      setPuestoSeleccionado("");
      setGrupoSeleccionado("");
      setEsObligatorio(false);
      onGuardado(true); // Acá sí recargamos porque cambia la estructura del evento
      setTimeout(() => {
        setFeedbackAgregarPuesto("normal");
      }, 4000);
    } catch (err) {
      setFeedbackAgregarPuesto("error");
      setError(err.message || "Error de conexión.");
      setTimeout(() => {
        setFeedbackAgregarPuesto("normal");
      }, 4000);
    } finally {
      setCargando(false);
    }
  };

  const handleActualizarObligatorio = async (eventoPuestoId, nuevoEstado) => {
    setCargando(true);
    setError(null);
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
      setCargando(false);
      onGuardado(true);
    } catch (err) {
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleQuitarPuesto = async (eventoPuestoId) => {
    if (!window.confirm("¿Quitar este puesto del evento?")) return;
    setCargando(true);
    setError(null);
    try {
      const response = await authFetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos/${eventoPuestoId}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);
      setCargando(false);
      onGuardado(true);
    } catch (err) {
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleAnotarse = async (eventoPuestoId) => {
    const nombre = (nombresEnEdicion[eventoPuestoId] || "").trim();
    if (!nombre) return setError("Escribí tu nombre antes de anotarte.");

    setCargando(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_URL}/api/organizador/eventos/${evento.id}/puestos/${eventoPuestoId}/asignaciones`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombrePersona: nombre }),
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

      setNombresEnEdicion((prev) => ({ ...prev, [eventoPuestoId]: "" }));
      setCargando(false);
      onGuardado(true);
    } catch (err) {
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const handleBorrarAsignacion = async (asignacionId) => {
    if (!window.confirm("¿Borrar esta asignación?")) return;
    setCargando(true);
    setError(null);

    try {
      const url = estaLogueado
        ? `${API_URL}/api/organizador/asignaciones/${asignacionId}`
        : `${API_URL}/api/organizador/asignaciones/${asignacionId}?token=${misTokens[asignacionId] || ""}`;

      const options = estaLogueado
        ? { method: "DELETE" }
        : { method: "DELETE" };

      const response = estaLogueado
        ? await authFetch(url, options)
        : await fetch(url, options);

      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error);

      if (!estaLogueado && misTokens[asignacionId]) {
        const nuevosTokens = { ...misTokens };
        delete nuevosTokens[asignacionId];
        setMisTokens(nuevosTokens);
        localStorage.setItem(
          "mis_tokens_asignaciones",
          JSON.stringify(nuevosTokens),
        );
      }

      setCargando(false);
      onGuardado(true);
    } catch (err) {
      setError(err.message || "Error de conexión.");
      setCargando(false);
    }
  };

  const puestosDelGrupoSeleccionado =
    gruposDisponibles
      .find((g) => g.id === parseInt(grupoSeleccionado, 10))
      ?.puestos?.filter(
        (p) => !puestosDelEvento.some((ep) => ep.puestoId === p.id),
      ) || [];

  const puedeEditar = estaLogueado;
  const tituloEncabezado =
    modo === "crear"
      ? "Nuevo Evento"
      : modo === "editar"
        ? "Editar Evento"
        : "Detalle del Evento";

  const puestosFiltradosYOrdenados = useMemo(() => {
    const filtrados =
      filtroGrupoId === null
        ? puestosDelEvento
        : puestosDelEvento.filter((ep) => ep.puesto?.grupoId === filtroGrupoId);

    return [...filtrados].sort((a, b) => {
      if (a.esObligatorio === b.esObligatorio) return 0;
      return a.esObligatorio ? -1 : 1;
    });
  }, [puestosDelEvento, filtroGrupoId]);

  const gruposEnEvento = useMemo(() => {
    const gruposMap = new Map();
    puestosDelEvento.forEach((ep) => {
      if (ep.puesto?.grupo) {
        gruposMap.set(ep.puesto.grupo.id, ep.puesto.grupo.nombre);
      }
    });
    return Array.from(gruposMap.entries()).map(([id, nombre]) => ({
      id,
      nombre,
    }));
  }, [puestosDelEvento]);

  let textoBoton = "Agregar puesto";
  let claseBoton = "modal-btn-agregar-puesto";

  if (feedbackAgregarPuesto === "exito") {
    textoBoton = "¡Puesto agregado! ✓";
    claseBoton += " estado-exito";
  } else if (feedbackAgregarPuesto === "error") {
    textoBoton = "Error al agregar ✕";
    claseBoton += " estado-error";
  }

  const videosIds = extraerIdsYoutube(descripcion);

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
        <h2 className="modal-titulo">{tituloEncabezado}</h2>
        {error && <div className="modal-error">{error}</div>}

        <div className="modal-seccion">
          <h3 className="modal-subtitulo">Información general</h3>
          <label className="modal-label">Título</label>
          <input
            type="text"
            className="modal-input"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            disabled={!puedeEditar}
          />

          <div className="modal-fila">
            <div className="modal-col">
              <label className="modal-label">Fecha</label>
              <input
                type="date"
                className="modal-input"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                disabled={!puedeEditar}
              />
            </div>
            <div className="modal-col">
              <label className="modal-label">Hora (opcional)</label>
              <input
                type="time"
                className="modal-input"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                disabled={!puedeEditar}
              />
            </div>
          </div>

          <label className="modal-label">Director de la reunión (nombre)</label>
          <input
            type="text"
            className="modal-input"
            value={director}
            onChange={(e) => setDirector(e.target.value)}
            disabled={!puedeEditar}
            placeholder="Ej: Pastor Juan"
          />

          <label className="modal-label">
            Descripción (opcional, podés pegar links de YouTube para referencia)
          </label>
          <textarea
            className="modal-textarea"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            disabled={!puedeEditar}
            rows={3}
          />

          {videosIds.length > 0 && modo !== "crear" && (
            <div className="modal-videos-container">
              <h4 className="modal-video-titulo">
                {videosIds.length === 1
                  ? "Video de referencia:"
                  : "Videos de referencia:"}
              </h4>
              {videosIds.map((vidId) => (
                <div key={vidId} className="modal-video-wrapper">
                  <iframe
                    src={`https://www.youtube.com/embed/${vidId}`}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              ))}
            </div>
          )}

          {puedeEditar && (
            <div className="modal-botones">
              <button
                className="modal-btn-guardar"
                onClick={handleGuardarEvento}
                disabled={cargando}
              >
                {cargando
                  ? "Guardando..."
                  : modo === "crear"
                    ? "Crear evento"
                    : "Guardar cambios"}
              </button>
              {modo === "editar" && (
                <button
                  className="modal-btn-eliminar"
                  onClick={handleEliminarEvento}
                  disabled={cargando}
                >
                  Eliminar evento
                </button>
              )}
            </div>
          )}
        </div>

        {modo !== "crear" && evento && (
          <div className="modal-seccion">
            <h3 className="modal-subtitulo">Archivos y recursos</h3>

            {archivosDelEvento.length === 0 && (
              <p className="modal-vacio">
                No hay archivos adjuntos a este evento.
              </p>
            )}

            {archivosDelEvento.length > 0 && (
              <ul className="modal-archivos-lista">
                {archivosDelEvento.map((archivo) => (
                  <li key={archivo.id} className="modal-archivo-item">
                    <div className="modal-archivo-info">
                      <span className="modal-archivo-icono">
                        {archivo.tipo === "pdf"
                          ? "📄"
                          : archivo.tipo === "audio"
                            ? "🎵"
                            : "🖼️"}
                      </span>
                      <span
                        className="modal-archivo-nombre"
                        title={archivo.nombreOriginal}
                      >
                        {archivo.nombreOriginal}
                      </span>
                    </div>
                    <div className="modal-archivo-acciones">
                      <a
                        href={archivo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="modal-archivo-btn-ver"
                      >
                        Ver / Descargar
                      </a>
                      {puedeEditar && (
                        <button
                          className="modal-archivo-btn-borrar"
                          onClick={() => handleEliminarArchivo(archivo.id)}
                          title="Eliminar archivo"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div
              className={`modal-subir-archivo-container ${isDragging ? "arrastrando" : ""}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <label className="modal-subir-archivo-btn">
                {subiendoArchivo
                  ? "Subiendo archivo..."
                  : isDragging
                    ? "Soltá el archivo aquí"
                    : "+ Subir o arrastrar archivo (PDF, Audio o Imagen)"}
                <input
                  type="file"
                  accept=".pdf,audio/*,image/*"
                  onChange={handleSubirArchivoInput}
                  disabled={subiendoArchivo}
                  style={{ display: "none" }}
                />
              </label>
            </div>
          </div>
        )}

        {modo !== "crear" && evento && (
          <div className="modal-seccion">
            <h3 className="modal-subtitulo">Puestos a cubrir</h3>
            {gruposEnEvento.length > 0 && (
              <div className="modal-filtros-grupos">
                <button
                  className={`modal-filtro-btn ${filtroGrupoId === null ? "activo" : ""}`}
                  onClick={() => setFiltroGrupoId(null)}
                >
                  Todos
                </button>
                {gruposEnEvento.map((grupo) => (
                  <button
                    key={grupo.id}
                    className={`modal-filtro-btn ${filtroGrupoId === grupo.id ? "activo" : ""}`}
                    onClick={() => setFiltroGrupoId(grupo.id)}
                  >
                    {grupo.nombre}
                  </button>
                ))}
              </div>
            )}

            {puestosFiltradosYOrdenados.length === 0 && (
              <p className="modal-vacio">
                {puestosDelEvento.length === 0
                  ? "Este evento todavía no tiene puestos asignados."
                  : "No hay puestos en este grupo."}
              </p>
            )}

            {puestosFiltradosYOrdenados.map((ep) => (
              <div key={ep.id} className="modal-puesto">
                <div className="modal-puesto-header">
                  <div>
                    <span className="modal-puesto-grupo">
                      {ep.puesto?.grupo?.nombre}
                    </span>
                    <span className="modal-puesto-nombre">
                      {ep.puesto?.nombre}
                    </span>
                    {ep.esObligatorio && (
                      <span className="modal-badge-obligatorio">
                        Obligatorio
                      </span>
                    )}
                  </div>
                  {puedeEditar && (
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        alignItems: "center",
                      }}
                    >
                      <label
                        style={{
                          fontSize: "14px",
                          fontWeight: "bold",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={ep.esObligatorio}
                          onChange={(e) =>
                            handleActualizarObligatorio(ep.id, e.target.checked)
                          }
                          disabled={cargando}
                        />{" "}
                        Obligatorio
                      </label>
                      <button
                        className="modal-btn-quitar-puesto"
                        onClick={() => handleQuitarPuesto(ep.id)}
                        disabled={cargando}
                      >
                        Quitar
                      </button>
                    </div>
                  )}
                </div>
                <div className="modal-asignaciones">
                  {ep.asignaciones && ep.asignaciones.length > 0 ? (
                    <ul className="modal-asignaciones-lista">
                      {ep.asignaciones.map((a) => {
                        const puedeBorrar = puedeEditar || !!misTokens[a.id];
                        return (
                          <li key={a.id} className="modal-asignacion-item">
                            <span>{a.nombrePersona}</span>
                            {puedeBorrar && (
                              <button
                                className="modal-btn-borrar-asignacion"
                                onClick={() => handleBorrarAsignacion(a.id)}
                                disabled={cargando}
                              >
                                ✕
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="modal-vacio-asignaciones">
                      Sin personas anotadas aún
                    </p>
                  )}
                </div>
                <div className="modal-anotarse">
                  <input
                    type="text"
                    className="modal-input-anotarse"
                    placeholder="Tu nombre para anotarte"
                    value={nombresEnEdicion[ep.id] || ""}
                    onChange={(e) =>
                      setNombresEnEdicion((prev) => ({
                        ...prev,
                        [ep.id]: e.target.value,
                      }))
                    }
                  />
                  <button
                    className="modal-btn-anotarse"
                    onClick={() => handleAnotarse(ep.id)}
                    disabled={cargando}
                  >
                    Anotarme
                  </button>
                </div>
              </div>
            ))}

            {puedeEditar && (
              <div className="modal-agregar-puesto">
                <h4 className="modal-agregar-puesto-titulo">
                  Agregar puesto a este evento
                </h4>
                <div className="modal-fila">
                  <div className="modal-col">
                    <label className="modal-label">Grupo</label>
                    <select
                      className="modal-input"
                      value={grupoSeleccionado}
                      onChange={(e) => {
                        setGrupoSeleccionado(e.target.value);
                        setPuestoSeleccionado("");
                      }}
                    >
                      <option value="">-- Elegí grupo --</option>
                      {gruposDisponibles.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="modal-col">
                    <label className="modal-label">Puesto</label>
                    <select
                      className="modal-input"
                      value={puestoSeleccionado}
                      onChange={(e) => setPuestoSeleccionado(e.target.value)}
                      disabled={!grupoSeleccionado}
                    >
                      <option value="">-- Elegí puesto --</option>
                      {puestosDelGrupoSeleccionado.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <label className="modal-checkbox-label">
                  <input
                    type="checkbox"
                    checked={esObligatorio}
                    onChange={(e) => setEsObligatorio(e.target.checked)}
                  />
                  <span>Marcar como obligatorio</span>
                </label>
                <button
                  className={claseBoton}
                  onClick={handleAgregarPuesto}
                  disabled={cargando || !puestoSeleccionado}
                >
                  {textoBoton}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default EventoModal;
