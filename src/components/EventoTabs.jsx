import { useState, useRef, useEffect } from "react";
import "./EventoTabs.css";

const extraerIdYoutube = (url) => {
  if (!url) return null;
  const regex =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = url.match(regex);
  return match ? match[1] : null;
};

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

  // Estados para agregar un nuevo ítem
  const [nuevoItemCrono, setNuevoItemCrono] = useState("");
  const [nuevaHoraCrono, setNuevaHoraCrono] = useState("");
  const [nuevaHoraFinCrono, setNuevaHoraFinCrono] = useState("");

  // Estados para editar un ítem
  const [editandoCronoId, setEditandoCronoId] = useState(null);
  const [editTexto, setEditTexto] = useState("");
  const [editHora, setEditHora] = useState("");
  const [editHoraFin, setEditHoraFin] = useState("");

  // NUEVO: Estado local para el orden visual mientras se arrastra
  const [ordenTemporal, setOrdenTemporal] = useState(null);
  const [draggedItemIndex, setDraggedItemIndex] = useState(null);

  const [nuevaNota, setNuevaNota] = useState("");
  const [notas, setNotas] = useState([]);
  const [canciones, setCanciones] = useState([]);

  const [filtroGrupoId, setFiltroGrupoId] = useState(null);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState("");
  const [puestoSeleccionado, setPuestoSeleccionado] = useState("");
  const [esObligatorio, setEsObligatorio] = useState(false);
  const [feedbackAgregar, setFeedbackAgregar] = useState("normal");

  const refArchivos = useRef(null);

  // Sincronizar el orden temporal con el real
  useEffect(() => {
    if (ordenTemporal === null) {
      // Si no estamos arrastrando, mostramos el orden real del evento
    }
  }, [evento]);

  useEffect(() => {
    let notasLimpias = [];
    if (Array.isArray(evento.notas)) {
      evento.notas.forEach((nota) => {
        if (typeof nota.texto === "string" && nota.texto.startsWith("[")) {
          try {
            const parseadas = JSON.parse(nota.texto);
            if (Array.isArray(parseadas)) {
              notasLimpias.push(...parseadas);
              return;
            }
          } catch (e) {}
        }
        notasLimpias.push(nota);
      });
    } else if (typeof evento.notas === "string" && evento.notas.trim() !== "") {
      notasLimpias = [{ id: Date.now(), texto: evento.notas }];
    }
    setNotas(notasLimpias);

    if (Array.isArray(evento.canciones)) {
      setCanciones(evento.canciones);
    } else {
      setCanciones([]);
    }
  }, [evento]);

  const scrollToRef = (ref) => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // --- CRONOGRAMA: AGREGAR ---
  const handleAddCrono = async () => {
    if (!nuevoItemCrono.trim()) return;
    const nuevo = {
      id: Date.now(),
      texto: nuevoItemCrono,
      hora: nuevaHoraCrono,
      horaFin: nuevaHoraFinCrono,
    };
    const nuevoCronograma = [...(evento.cronograma || []), nuevo];
    await onGuardarEvento({ cronograma: nuevoCronograma });

    setNuevoItemCrono("");
    setNuevaHoraCrono("");
    setNuevaHoraFinCrono("");
  };

  const handleDeleteCrono = async (id) => {
    if (
      !window.confirm("¿Seguro que querés eliminar este ítem del cronograma?")
    )
      return;
    const nuevoCronograma = evento.cronograma.filter((item) => item.id !== id);
    await onGuardarEvento({ cronograma: nuevoCronograma });
  };

  // --- CRONOGRAMA: EDITAR ---
  const iniciarEdicionCrono = (item) => {
    setEditandoCronoId(item.id);
    setEditTexto(item.texto);
    setEditHora(item.hora || "");
    setEditHoraFin(item.horaFin || "");
  };

  const cancelarEdicionCrono = () => {
    setEditandoCronoId(null);
    setEditTexto("");
    setEditHora("");
    setEditHoraFin("");
  };

  const guardarEdicionCrono = async (id) => {
    const nuevoCronograma = evento.cronograma.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          texto: editTexto,
          hora: editHora,
          horaFin: editHoraFin,
        };
      }
      return item;
    });
    await onGuardarEvento({ cronograma: nuevoCronograma });
    cancelarEdicionCrono();
  };

  // --- CRONOGRAMA: DRAG & DROP MEJORADO ---
  const handleDragStart = (e, index) => {
    if (!puedeEditar) return;
    setDraggedItemIndex(index);
    // Copiamos el arreglo actual al estado temporal para manipularlo visualmente
    setOrdenTemporal([...evento.cronograma]);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", e.target.outerHTML);
  };

  const handleDragOverItem = (e, index) => {
    e.preventDefault(); // Permite que se suelte aquí
    if (
      draggedItemIndex === null ||
      draggedItemIndex === index ||
      !ordenTemporal
    )
      return;

    // Reordenamos visualmente el estado temporal sin tocar la base de datos
    const nuevoOrden = [...ordenTemporal];
    const itemArrastrado = nuevoOrden.splice(draggedItemIndex, 1)[0];
    nuevoOrden.splice(index, 0, itemArrastrado);

    setOrdenTemporal(nuevoOrden);
    setDraggedItemIndex(index); // Actualizamos el índice del elemento que estamos arrastrando
  };

  const handleDropItem = async (e) => {
    e.preventDefault();

    // Cuando el usuario suelta, guardamos el orden temporal en el backend
    if (ordenTemporal) {
      await onGuardarEvento({ cronograma: ordenTemporal });
    }

    // Limpiamos los estados de arrastre
    setOrdenTemporal(null);
    setDraggedItemIndex(null);
  };

  const handleDragEnd = () => {
    // Si por alguna razón el drop falla o se cancela, limpiamos los estados
    setOrdenTemporal(null);
    setDraggedItemIndex(null);
  };

  // --- NOTAS ---
  const handleAgregarNota = async () => {
    if (!nuevaNota.trim()) return;
    const nueva = { id: Date.now(), texto: nuevaNota.trim() };
    const nuevasNotas = [...notas, nueva];
    await onGuardarEvento({ notas: nuevasNotas });
    setNuevaNota("");
  };

  const handleEliminarNota = async (id) => {
    if (!window.confirm("¿Eliminar esta nota?")) return;
    const nuevasNotas = notas.filter((n) => n.id !== id);
    await onGuardarEvento({ notas: nuevasNotas });
  };

  // --- CANCIONES ---
  const handleAddCancion = async () => {
    const nombre = prompt("Nombre de la canción:");
    if (!nombre) return;
    const link = prompt("Link de referencia (YouTube u otro):");
    const nuevaCancion = { id: Date.now(), nombre, link };
    const nuevasCanciones = [...canciones, nuevaCancion];
    await onGuardarEvento({ canciones: nuevasCanciones });
  };

  const handleEliminarCancion = async (id) => {
    if (!window.confirm("¿Eliminar esta canción de la lista?")) return;
    const nuevasCanciones = canciones.filter((c) => c.id !== id);
    await onGuardarEvento({ canciones: nuevasCanciones });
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

  // EXTRAER LISTA DE ASIGNADOS PARA EL RESUMEN
  const asignadosResumen = [];
  (evento.eventosPuestos || []).forEach((ep) => {
    if (ep.asignaciones && ep.asignaciones.length > 0) {
      ep.asignaciones.forEach((a) => {
        if (!asignadosResumen.find((x) => x.nombre === a.nombrePersona)) {
          asignadosResumen.push({
            nombre: a.nombrePersona,
            grupo: ep.puesto?.grupo?.nombre,
          });
        }
      });
    }
  });

  // SI ESTAMOS ARRASTRANDO, USAMOS EL ORDEN TEMPORAL. SI NO, EL ORIGINAL.
  const cronogramaAMostrar = ordenTemporal || evento.cronograma || [];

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
              {cronogramaAMostrar.map((item, index) => (
                <li
                  key={item.id}
                  className={`crono-item ${draggedItemIndex === index ? "dragging" : ""}`}
                  draggable={puedeEditar && editandoCronoId !== item.id}
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOverItem(e, index)}
                  onDrop={handleDropItem}
                  onDragEnd={handleDragEnd}
                >
                  {editandoCronoId === item.id ? (
                    <div className="crono-edit-mode">
                      <div className="crono-edit-times">
                        <input
                          type="time"
                          value={editHora}
                          onChange={(e) => setEditHora(e.target.value)}
                          className="input-crono-edit-hora"
                          title="Hora de inicio"
                        />
                        <span>-</span>
                        <input
                          type="time"
                          value={editHoraFin}
                          onChange={(e) => setEditHoraFin(e.target.value)}
                          className="input-crono-edit-hora"
                          title="Hora de fin"
                        />
                      </div>
                      <input
                        type="text"
                        value={editTexto}
                        onChange={(e) => setEditTexto(e.target.value)}
                        className="input-crono-edit-texto"
                      />
                      <div className="crono-edit-botones">
                        <button
                          className="btn-guardar-edit"
                          onClick={() => guardarEdicionCrono(item.id)}
                        >
                          ✓
                        </button>
                        <button
                          className="btn-cancelar-edit"
                          onClick={cancelarEdicionCrono}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {puedeEditar && <div className="drag-handle">☰</div>}
                      <span className="crono-hora">
                        {item.hora || "--:--"}{" "}
                        {item.horaFin && `- ${item.horaFin}`}
                      </span>
                      <span className="crono-texto">{item.texto}</span>
                      {puedeEditar && (
                        <div className="crono-acciones">
                          <button
                            className="btn-editar-item"
                            onClick={() => iniciarEdicionCrono(item)}
                            title="Editar"
                          >
                            ✎
                          </button>
                          <button
                            className="btn-borrar-item"
                            onClick={() => handleDeleteCrono(item.id)}
                            title="Eliminar"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>

            {puedeEditar && (
              <div className="crono-add-box">
                <div className="crono-add-times">
                  <input
                    type="time"
                    value={nuevaHoraCrono}
                    onChange={(e) => setNuevaHoraCrono(e.target.value)}
                    className="input-crono"
                    title="Inicio"
                  />
                  <span>-</span>
                  <input
                    type="time"
                    value={nuevaHoraFinCrono}
                    onChange={(e) => setNuevaHoraFinCrono(e.target.value)}
                    className="input-crono"
                    title="Fin"
                  />
                </div>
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

            {asignadosResumen.length > 0 && (
              <div className="resumen-asignados">
                <h4 className="resumen-titulo">
                  Equipo confirmado para este evento:
                </h4>
                <ul className="resumen-lista">
                  {asignadosResumen.map((p, idx) => (
                    <li key={idx}>
                      <span className="resumen-nombre">{p.nombre}</span>
                      <span className="resumen-grupo">({p.grupo})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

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
                  <div style={{ display: "flex", gap: "10px" }}>
                    {c.link && (
                      <button
                        className="btn-link-cancion"
                        onClick={() => {
                          setTabActiva("archivos");
                          setTimeout(() => scrollToRef(refArchivos), 100);
                        }}
                      >
                        Ver en Archivos
                      </button>
                    )}
                    {puedeEditar && (
                      <button
                        className="btn-borrar-cancion"
                        onClick={() => handleEliminarCancion(c.id)}
                        title="Eliminar canción"
                      >
                        ✕
                      </button>
                    )}
                  </div>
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

            {puedeEditar && (
              <div className="notas-editor">
                <textarea
                  className="input-notas"
                  rows={4}
                  value={nuevaNota}
                  onChange={(e) => setNuevaNota(e.target.value)}
                  placeholder="Escribe una nota nueva aquí..."
                />
                <button
                  className="btn-add"
                  style={{ marginTop: "10px", marginBottom: "30px" }}
                  onClick={handleAgregarNota}
                >
                  + Agregar Nota
                </button>
              </div>
            )}

            {notas && Array.isArray(notas) && notas.length > 0 ? (
              <div className="notas-lectura">
                {notas.map((nota) => (
                  <div key={nota.id} className="nota-item">
                    <p>{nota.texto}</p>
                    {puedeEditar && (
                      <button
                        className="btn-borrar-nota"
                        onClick={() => handleEliminarNota(nota.id)}
                        title="Eliminar nota"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="texto-vacio">
                No hay notas guardadas para este evento.
              </p>
            )}
          </div>
        )}

        {tabActiva === "archivos" && (
          <div className="tab-pane" ref={refArchivos}>
            <h3 className="tab-titulo">Archivos y Links</h3>

            {canciones &&
              Array.isArray(canciones) &&
              canciones.filter((c) => c.link).length > 0 && (
                <div className="seccion-links-canciones">
                  <h4 className="subtitulo-seccion">
                    Links de Referencia de Canciones
                  </h4>
                  {canciones
                    .filter((c) => c.link)
                    .map((c) => {
                      const videoId = extraerIdYoutube(c.link);
                      return (
                        <div key={`link-${c.id}`} className="cancion-link-card">
                          <div className="cancion-link-header">
                            <span className="cancion-link-nombre">
                              🎵 {c.nombre}
                            </span>
                            {!videoId && (
                              <button
                                className="btn-copiar-link"
                                onClick={() => {
                                  navigator.clipboard.writeText(c.link);
                                  alert("Link copiado al portapapeles");
                                }}
                              >
                                Copiar Link
                              </button>
                            )}
                          </div>
                          {videoId ? (
                            <div className="video-wrapper">
                              <iframe
                                src={`https://www.youtube.com/embed/${videoId}`}
                                title={`Video de ${c.nombre}`}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              ></iframe>
                            </div>
                          ) : (
                            <div className="link-texto-container">
                              <a
                                href={c.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="link-texto"
                              >
                                {c.link}
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

            <h4 className="subtitulo-seccion" style={{ marginTop: "30px" }}>
              Archivos del Evento
            </h4>
            <div className="lista-archivos">
              {archivosDelEvento.length === 0 && (
                <p className="texto-vacio">No hay archivos subidos aún.</p>
              )}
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
