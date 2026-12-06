import { useState } from "react";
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

  const inicioMes = startOfMonth(mesActual);
  const finMes = endOfMonth(mesActual);
  const inicioSemana = startOfWeek(inicioMes, { weekStartsOn: 1 });
  const finSemana = endOfWeek(finMes, { weekStartsOn: 1 });

  const dias = [];
  let dia = inicioSemana;
  while (dia <= finSemana) {
    dias.push(dia);
    dia = addDays(dia, 1);
  }

  const eventosDelDia = (fecha) => {
    return eventos.filter((evento) => {
      const fechaEvento = parseISO(evento.fecha);
      return isSameDay(fechaEvento, fecha);
    });
  };

  const irMesAnterior = () => setMesActual(subMonths(mesActual, 1));
  const irMesSiguiente = () => setMesActual(addMonths(mesActual, 1));
  const irHoy = () => setMesActual(new Date());

  const diasSemana = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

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

        {dias.map((diaIterado) => {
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
