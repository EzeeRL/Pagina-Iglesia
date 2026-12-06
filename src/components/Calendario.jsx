import { useState, useEffect } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  parseISO,
} from "date-fns";
import { es } from "date-fns/locale";
import "./Calendario.css";

function Calendario({ eventos, onDiaClick, onEventoClick }) {
  const [mesActual, setMesActual] = useState(new Date());
  const [esMovil, setEsMovil] = useState(false);
  const [semanaActualIndex, setSemanaActualIndex] = useState(0);

  // Detectar si es móvil
  useEffect(() => {
    const checkMobile = () => {
      setEsMovil(window.innerWidth <= 768);
    };

    // Chequeo inicial
    checkMobile();

    // Listener para cambios de tamaño
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Resetear la página de la semana al cambiar de mes
  useEffect(() => {
    setSemanaActualIndex(0);
  }, [mesActual]);

  const inicioMes = startOfMonth(mesActual);
  const finMes = endOfMonth(mesActual);

  // Para la vista de escritorio (calendario grid)
  const inicioSemanaGrid = startOfWeek(inicioMes, { weekStartsOn: 1 });
  const finSemanaGrid = endOfWeek(finMes, { weekStartsOn: 1 });

  const diasGrid = [];
  let diaGrid = inicioSemanaGrid;
  while (diaGrid <= finSemanaGrid) {
    diasGrid.push(diaGrid);
    diaGrid = addDays(diaGrid, 1);
  }

  // Para la vista de móvil (semanas del mes)
  const semanasDelMes = [];
  let inicioSemana = startOfWeek(inicioMes, { weekStartsOn: 1 });
  const finMesReferencia = endOfMonth(mesActual);

  while (inicioSemana <= finMesReferencia) {
    const finDeEstaSemana = endOfWeek(inicioSemana, { weekStartsOn: 1 });
    const diasSemana = [];
    for (let i = 0; i < 7; i++) {
      diasSemana.push(addDays(inicioSemana, i));
    }
    semanasDelMes.push(diasSemana);
    inicioSemana = addDays(inicioSemana, 7);
  }

  const eventosDelDia = (fecha) => {
    return eventos.filter((evento) => {
      const fechaEvento = parseISO(evento.fecha);
      return isSameDay(fechaEvento, fecha);
    });
  };

  const irMesAnterior = () => setMesActual(subMonths(mesActual, 1));
  const irMesSiguiente = () => setMesActual(addMonths(mesActual, 1));
  const irHoy = () => {
    setMesActual(new Date());
    // Calcular en qué semana del mes cae hoy
    const inicioSemanaHoy = startOfWeek(new Date(), { weekStartsOn: 1 });
    const inicioMesHoy = startOfMonth(new Date());
    const inicioSemanaMes = startOfWeek(inicioMesHoy, { weekStartsOn: 1 });

    const diffTime = Math.abs(inicioSemanaHoy - inicioSemanaMes);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    setSemanaActualIndex(Math.floor(diffDays / 7));
  };

  const diasSemana = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  // RENDERIZADO PARA MÓVIL (LISTA SEMANAL)
  if (esMovil) {
    const diasDeLaSemanaActual = semanasDelMes[semanaActualIndex] || [];
    const esPrimeraSemana = semanaActualIndex === 0;
    const esUltimaSemana = semanaActualIndex === semanasDelMes.length - 1;

    return (
      <div className="calendario-wrapper movil">
        <div className="calendario-header">
          <button
            className="calendario-nav-btn"
            onClick={() =>
              esPrimeraSemana
                ? irMesAnterior()
                : setSemanaActualIndex((prev) => prev - 1)
            }
            aria-label="Anterior"
          >
            ‹
          </button>

          <div className="calendario-titulo-mes">
            {format(mesActual, "MMMM 'de' yyyy", { locale: es })}
            <div className="semana-indicador">
              Semana {semanaActualIndex + 1} de {semanasDelMes.length}
            </div>
          </div>

          <button
            className="calendario-nav-btn"
            onClick={() =>
              esUltimaSemana
                ? irMesSiguiente()
                : setSemanaActualIndex((prev) => prev + 1)
            }
            aria-label="Siguiente"
          >
            ›
          </button>
        </div>

        <div className="calendario-hoy-btn-wrapper">
          <button className="calendario-hoy-btn" onClick={irHoy}>
            Ir a Hoy
          </button>
        </div>

        <div className="lista-semanal">
          {diasDeLaSemanaActual.map((dia) => {
            const eventosDia = eventosDelDia(dia);
            const esHoy = isSameDay(dia, new Date());
            const esDelMes = isSameMonth(dia, mesActual);

            return (
              <div
                key={dia.toISOString()}
                className={`lista-dia-item ${!esDelMes ? "fuera-mes" : ""} ${esHoy ? "es-hoy" : ""}`}
                onClick={() => onDiaClick(dia)}
              >
                <div className="lista-dia-header">
                  <span className="lista-dia-nombre">
                    {format(dia, "EEEE", { locale: es })}
                  </span>
                  <span className="lista-dia-numero">
                    {format(dia, "d 'de' MMMM", { locale: es })}
                  </span>
                </div>

                <div className="lista-dia-eventos">
                  {eventosDia.length === 0 ? (
                    <span className="sin-eventos">Sin eventos</span>
                  ) : (
                    eventosDia.map((evento) => (
                      <div
                        key={evento.id}
                        className="lista-evento-pill"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEventoClick(evento);
                        }}
                      >
                        {evento.hora && (
                          <span className="lista-evento-hora">
                            {evento.hora}
                          </span>
                        )}
                        <span className="lista-evento-titulo">
                          {evento.titulo}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // RENDERIZADO PARA ESCRITORIO (CALENDARIO CLÁSICO)
  return (
    <div className="calendario-wrapper">
      <div className="calendario-header">
        <button
          className="calendario-nav-btn"
          onClick={irMesAnterior}
          aria-label="Mes anterior"
        >
          ‹
        </button>

        <div className="calendario-titulo-mes">
          {format(mesActual, "MMMM 'de' yyyy", { locale: es })}
        </div>

        <button
          className="calendario-nav-btn"
          onClick={irMesSiguiente}
          aria-label="Mes siguiente"
        >
          ›
        </button>
      </div>

      <div className="calendario-hoy-btn-wrapper">
        <button className="calendario-hoy-btn" onClick={irHoy}>
          Hoy
        </button>
      </div>

      <div className="calendario-grid">
        {diasSemana.map((nombre) => (
          <div key={nombre} className="calendario-dia-semana">
            {nombre}
          </div>
        ))}

        {diasGrid.map((diaIterado) => {
          const eventosDia = eventosDelDia(diaIterado);
          const esDelMes = isSameMonth(diaIterado, mesActual);
          const esHoy = isSameDay(diaIterado, new Date());

          return (
            <div
              key={diaIterado.toISOString()}
              className={`calendario-celda ${
                !esDelMes ? "calendario-celda-fuera" : ""
              } ${esHoy ? "calendario-celda-hoy" : ""}`}
              onClick={() => onDiaClick(diaIterado)}
            >
              <div className="calendario-numero-dia">
                {format(diaIterado, "d")}
              </div>

              <div className="calendario-eventos-dia">
                {eventosDia.map((evento) => (
                  <div
                    key={evento.id}
                    className="calendario-evento-pill"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventoClick(evento);
                    }}
                    title={evento.titulo}
                  >
                    {evento.hora && (
                      <span className="calendario-evento-hora">
                        {evento.hora}
                      </span>
                    )}
                    <span className="calendario-evento-titulo">
                      {evento.titulo}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Calendario;
