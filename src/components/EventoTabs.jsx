import { useState, useRef } from "react";
import "./EventoTabs.css";

function EventoTabs({
  evento,
  puedeEditar,
  archivosDelEvento,
  onGuardarEvento,
  onSubirArchivo,
  onEliminarArchivo,
  isDragging,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  subiendoArchivo,
  misTokens,
  handleAnotarse,
  handleBorrarAsignacion,
  handleQuitarPuesto,
  handleActualizarObligatorio,
  handleAgregarPuesto,
  gruposDisponibles,
}) {
  const [tabActiva, setTabActiva] = useState("cronograma");

  const [nuevoItemCrono, setNuevoItemCrono] = useState("");
  const [nuevaHoraCrono, setNuevaHoraCrono] = useState("");

  const [notas, setNotas] = useState(evento.notas || "");
  const [canciones, setCanciones] = useState(evento.canciones || []);

  const [filtroGrupoId, setFiltroGrupoId] = useState(null);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState("");
  const [puestoSeleccionado, setPuestoSeleccionado] = useState("");
  const [esObligatorio, setEsObligatorio] = useState(false);
  const [feedbackAgregar, setFeedbackAgregar] = useState("normal");

  const refArchivos = useRef(null);

  const scrollToRef = (ref) => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAddCrono = () => {
    if (!nuevoItemCrono.trim()) return;
    const nuevo = {
      id: Date.now(),
      texto: nuevoItemCrono,
      hora: nuevaHoraCrono,
    };
    const nuevoCronograma = [...(evento.cronograma || []), nuevo];
    onGuardarEvento({ cronograma: nuevoCronograma });
    setNuevoItemCrono("");
    setNuevaHoraCrono("");
  };

  const handleDeleteCrono = (id) => {
    const nuevoCronograma = evento.cronograma.filter((item) => item.id !== id);
    onGuardarEvento({ cronograma: nuevoCronograma });
  };

  const handleGuardarNotas = () => {
    onGuardarEvento({ notas });
  };

  const handleAddCancion = () => {
    const nombre = prompt("Nombre de la canción:");
    if (!nombre) return;
    const link = prompt("Link de YouTube (opcional):");

    const nuevaCancion = { id: Date.now(), nombre, link };
    const nuevasCanciones = [...canciones, nuevaCancion];
    setCanciones(nuevasCanciones);
    onGuardarEvento({ canciones: nuevasCanciones });
  };

  const puestosFiltrados =
    filtroGrupoId === null
      ? evento.eventosPuestos || []
      : (evento.eventosPuestos || []).filter(
          (ep) => ep.puesto?.grupoId === filtroGrupoId,
        );

  const puestosFiltradosYOrdenados = [...puestosFiltrados].sort((a, b) => {
    if (a.esObligatorio === b.esObligatorio) return 0;
    return a.esObligatorio ? -1 : 1;
  });

  const gruposEnEvento = [];
  (evento.eventosPuestos || []).forEach((ep) => {
    if (
      ep.puesto?.grupo &&
      !gruposEnEvento.find((g) => g.id === ep.puesto.grupo.id)
    ) {
      gruposEnEvento.push(ep.puesto.grupo);
    }
  });

  const puestosDisponibles =
    gruposDisponibles
      .find((g) => g.id === parseInt(grupoSeleccionado, 10))
      ?.puestos?.filter(
        (p) =>
          !(evento.eventosPuestos || []).some((ep) => ep.puestoId === p.id),
      ) || [];

  const manejarAgregarPuesto = async () => {
    if (!puestoSeleccionado) return;
    setFeedbackAgregar("normal");
    const exito = await handleAgregarPuesto(
      parseInt(puestoSeleccionado, 10),
      esObligatorio,
    );
    if (exito) {
      setFeedbackAgregar("exito");
      setPuestoSeleccionado("");
      setGrupoSeleccionado("");
      setEsObligatorio(false);
      setTimeout(() => setFeedbackAgregar("normal"), 3000);
    } else {
      setFeedbackAgregar("error");
      setTimeout(() => setFeedbackAgregar("normal"), 3000);
    }
  };

  const tabs = [
    {
      id: "cronograma",
      titulo: "Cronograma",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path stroke="none" d="M0 0h24v24H0z" fill="none" />
          <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
          <path d="M12 12h3.5" />
          <path d="M12 7v5" />
        </svg>
      ),
    },
    {
      id: "equipo",
      titulo: "Equipo",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path stroke="none" d="M0 0h24v24H0z" fill="none" />
          <path d="M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />
          <path d="M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1" />
          <path d="M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />
          <path d="M17 10h2a2 2 0 0 1 2 2v1" />
          <path d="M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />
          <path d="M3 13v-1a2 2 0 0 1 2 -2h2" />
        </svg>
      ),
    },
    {
      id: "canciones",
      titulo: "Canciones",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path stroke="none" d="M0 0h24v24H0z" fill="none" />
          <path d="M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
          <path d="M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
          <path d="M9 17v-13h10v13" />
          <path d="M9 8h10" />
        </svg>
      ),
    },
    {
      id: "notas",
      titulo: "Notas",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path stroke="none" d="M0 0h24v24H0z" fill="none" />
          <path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" />
          <path d="M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2" />
          <path d="M9 12v-1h6v1" />
          <path d="M12 11v6" />
          <path d="M11 17h2" />
        </svg>
      ),
    },
    {
      id: "archivos",
      titulo: "Archivos y Links",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path stroke="none" d="M0 0h24v24H0z" fill="none" />
          <path d="M15 3v4a1 1 0 0 0 1 1h4" />
          <path d="M18 17h-7a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h4l5 5v7a2 2 0 0 1 -2 2" />
          <path d="M16 17v2a2 2 0 0 1 -2 2h-7a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h2" />
        </svg>
      ),
    },
  ];

  let textoBoton = "Agregar puesto";
  let claseBoton = "btn-add-crono";
  if (feedbackAgregar === "exito") {
    textoBoton = "¡Agregado! ✓";
    claseBoton += " btn-exito";
  } else if (feedbackAgregar === "error") {
    textoBoton = "Error ✕";
    claseBoton += " btn-error";
  }

  return (
    <div className="tabs-container">
      <div className="tabs-nav">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${tabActiva === tab.id ? "activa" : ""}`}
            onClick={() => setTabActiva(tab.id)}
            title={tab.titulo}
            aria-label={tab.titulo}
          >
            {tab.icon}
          </button>
        ))}
      </div>

      <div className="tabs-content">
        {tabActiva === "cronograma" && (
          <div className="tab-pane">
            <h3 className="tab-titulo">Cronograma</h3>
            <ul className="crono-lista">
              {(evento.cronograma || []).map((item) => (
                <li key={item.id} className="crono-item">
                  <span className="crono-hora">{item.hora || "--:--"}</span>
                  <span className="crono-texto">{item.texto}</span>
                  {puedeEditar && (
                    <button
                      className="btn-borrar-item"
                      onClick={() => handleDeleteCrono(item.id)}
                    >
                      ✕
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {puedeEditar && (
              <div className="crono-add-box">
                <input
                  type="time"
                  value={nuevaHoraCrono}
                  onChange={(e) => setNuevaHoraCrono(e.target.value)}
                  className="input-crono"
                />
                <input
                  type="text"
                  placeholder="Ej: Bienvenida..."
                  value={nuevoItemCrono}
                  onChange={(e) => setNuevoItemCrono(e.target.value)}
                  className="input-crono-text"
                />
                <button className="btn-add-crono" onClick={handleAddCrono}>
                  + Agregar
                </button>
              </div>
            )}
          </div>
        )}

        {tabActiva === "equipo" && (
          <div className="tab-pane">
            <h3 className="tab-titulo">Equipo</h3>

            {gruposEnEvento.length > 0 && (
              <div className="modal-filtros-grupos">
                <button
                  className={`modal-filtro-btn ${filtroGrupoId === null ? "activo" : ""}`}
                  onClick={() => setFiltroGrupoId(null)}
                >
                  Todos
                </button>
                {gruposEnEvento.map((g) => (
                  <button
                    key={g.id}
                    className={`modal-filtro-btn ${filtroGrupoId === g.id ? "activo" : ""}`}
                    onClick={() => setFiltroGrupoId(g.id)}
                  >
                    {g.nombre}
                  </button>
                ))}
              </div>
            )}

            {puestosFiltradosYOrdenados.length === 0 && (
              <p className="texto-vacio" style={{ marginBottom: "20px" }}>
                {(evento.eventosPuestos || []).length === 0
                  ? "No hay puestos asignados a este evento."
                  : "No hay puestos en este grupo."}
              </p>
            )}

            {puestosFiltradosYOrdenados.map((ep) => (
              <div key={ep.id} className="equipo-puesto-card">
                <div className="equipo-puesto-header">
                  <div className="equipo-puesto-info">
                    <div className="equipo-puesto-top">
                      <span className="badge-grupo">
                        {ep.puesto?.grupo?.nombre}
                      </span>
                      {ep.esObligatorio && (
                        <span className="badge-obligatorio">Obligatorio</span>
                      )}
                    </div>
                    <div className="equipo-puesto-bottom">
                      <span className="nombre-puesto">{ep.puesto?.nombre}</span>
                    </div>
                  </div>

                  {puedeEditar && (
                    <div className="equipo-puesto-acciones">
                      <label className="check-obligatorio">
                        <input
                          type="checkbox"
                          checked={ep.esObligatorio}
                          onChange={(e) =>
                            handleActualizarObligatorio(ep.id, e.target.checked)
                          }
                        />
                        Obligatorio
                      </label>
                      <button
                        className="btn-quitar"
                        onClick={() => handleQuitarPuesto(ep.id)}
                      >
                        Quitar
                      </button>
                    </div>
                  )}
                </div>

                <div className="equipo-asignados">
                  {ep.asignaciones?.length > 0 ? (
                    <ul>
                      {ep.asignaciones.map((a) => (
                        <li key={a.id}>
                          {a.nombrePersona}
                          {(puedeEditar || misTokens[a.id]) && (
                            <button
                              onClick={() => handleBorrarAsignacion(a.id)}
                            >
                              ✕
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="texto-vacio">Sin personas asignadas</p>
                  )}
                </div>

                <div className="equipo-input">
                  <input
                    type="text"
                    placeholder="Nombre..."
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleAnotarse(ep.id, e.target.value);
                        e.target.value = "";
                      }
                    }}
                  />
                  <button
                    onClick={(e) => {
                      const input = e.target.previousSibling;
                      handleAnotarse(ep.id, input.value);
                      input.value = "";
                    }}
                  >
                    Asignar
                  </button>
                </div>
              </div>
            ))}

            {puedeEditar && (
              <div
                className="modal-agregar-puesto"
                style={{ marginTop: "30px" }}
              >
                <h4 className="modal-agregar-puesto-titulo">
                  Agregar nuevo puesto a este evento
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
                      {puestosDisponibles.map((p) => (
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
                  style={{ width: "100%" }}
                  onClick={manejarAgregarPuesto}
                  disabled={!puestoSeleccionado}
                >
                  {textoBoton}
                </button>
              </div>
            )}
          </div>
        )}

        {tabActiva === "canciones" && (
          <div className="tab-pane">
            <h3 className="tab-titulo">Canciones</h3>
            <ul className="lista-canciones">
              {canciones.map((c) => (
                <li key={c.id} className="cancion-item">
                  <span>{c.nombre}</span>
                  {c.link && (
                    <button
                      className="btn-link-cancion"
                      onClick={() => {
                        setTabActiva("archivos");
                        setTimeout(() => scrollToRef(refArchivos), 100);
                      }}
                    >
                      Ver Link de Referencia
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {puedeEditar && (
              <button className="btn-add" onClick={handleAddCancion}>
                + Agregar Canción
              </button>
            )}
          </div>
        )}

        {tabActiva === "notas" && (
          <div className="tab-pane">
            <h3 className="tab-titulo">Notas</h3>
            <textarea
              className="input-notas"
              rows={6}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              onBlur={handleGuardarNotas}
              disabled={!puedeEditar}
              placeholder="Escribe notas importantes aquí..."
            />
          </div>
        )}

        {tabActiva === "archivos" && (
          <div className="tab-pane" ref={refArchivos}>
            <h3 className="tab-titulo">Archivos y Links</h3>
            <div className="lista-archivos">
              {archivosDelEvento.map((archivo) => (
                <div key={archivo.id} className="archivo-card">
                  <span className="icono-archivo">
                    {archivo.tipo === "pdf"
                      ? "📄"
                      : archivo.tipo === "audio"
                        ? "🎵"
                        : "🖼️"}
                  </span>
                  <span className="nombre-archivo">
                    {archivo.nombreOriginal}
                  </span>
                  <a
                    href={archivo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ver-archivo"
                  >
                    Ver
                  </a>
                  {puedeEditar && (
                    <button
                      className="btn-borrar-archivo"
                      onClick={() => onEliminarArchivo(archivo.id)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div
              className={`dropzone ${isDragging ? "active" : ""}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <label className="dropzone-label">
                {subiendoArchivo
                  ? "Subiendo..."
                  : "+ Arrastrá o hacé clic para subir un archivo"}
                <input
                  type="file"
                  onChange={(e) => onSubirArchivo(e.target.files[0])}
                  disabled={subiendoArchivo}
                  style={{ display: "none" }}
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default EventoTabs;
