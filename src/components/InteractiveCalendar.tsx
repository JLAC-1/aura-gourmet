import React, { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Check } from 'lucide-react';
import { formatLocalDate, getLocalDateString } from '../utils/dateUtils';

interface InteractiveCalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  minDate?: string;
}

export const InteractiveCalendar: React.FC<InteractiveCalendarProps> = ({
  selectedDate,
  onSelectDate,
  minDate,
}) => {
  // Current viewed month in calendar
  const initialDate = selectedDate ? new Date(selectedDate + 'T00:00:00') : new Date();
  const [currentYear, setCurrentYear] = useState<number>(initialDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(initialDate.getMonth()); // 0-indexed
  const gridRef = useRef<HTMLDivElement | null>(null);

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const weekDayHeaders = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  // Quick helper dates (en hora local del navegador)
  const today = new Date();
  const todayStr = formatLocalDate(today);

  const tomorrowStr = getLocalDateString(1);
  const dayAfterTomorrowStr = getLocalDateString(2);
  const weekendStr = (() => {
    const d = new Date();
    const dayOfWeek = d.getDay();
    const daysUntilSaturday = (6 - dayOfWeek + 7) % 7 || 7;
    d.setDate(d.getDate() + daysUntilSaturday);
    return formatLocalDate(d);
  })();

  const isTodayMonday = today.getDay() === 1;
  const tomorrowObj = new Date();
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const isTomorrowMonday = tomorrowObj.getDay() === 1;

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const selectDateAndSyncMonth = (dateStr: string) => {
    const parts = dateStr.split('-').map(Number);
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      setCurrentYear(parts[0]);
      setCurrentMonth(parts[1] - 1);
    }
    onSelectDate(dateStr);
  };
  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Navegación con flechas del teclado entre los días activos del mes
  const handleDayKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentDay: number) => {
    let offset: number;
    if (e.key === 'ArrowRight') offset = 1;
    else if (e.key === 'ArrowLeft') offset = -1;
    else if (e.key === 'ArrowDown') offset = 7;
    else if (e.key === 'ArrowUp') offset = -7;
    else return;

    e.preventDefault();
    let targetDay = currentDay + offset;
    const maxStep = 31;
    let guard = 0;

    while (targetDay >= 1 && targetDay <= daysInMonth && guard < maxStep) {
      const nextBtn = gridRef.current?.querySelector<HTMLButtonElement>(
        `button[data-day="${targetDay}"]:not(:disabled)`
      );
      if (nextBtn) {
        nextBtn.focus();
        return;
      }
      targetDay += offset > 0 ? 1 : -1;
      guard++;
    }
  };

  // Build calendar matrix
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  // In JS getDay(): 0 is Sunday, 1 is Monday ... 6 is Saturday.
  // We want Monday = 0, Sunday = 6
  let firstDayIndex = firstDayOfMonth.getDay() - 1;
  if (firstDayIndex === -1) firstDayIndex = 6;

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const daysArray = [];
  // Empty padding for previous month days
  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }
  // Days of month
  for (let day = 1; day <= daysInMonth; day++) {
    const monthStr = String(currentMonth + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
    daysArray.push({
      dayNumber: day,
      dateString: dateStr,
    });
  }

  // Format nice display of selected date
  const selectedDateObj = new Date(selectedDate + 'T00:00:00');
  const selectedDateFormatted = !isNaN(selectedDateObj.getTime())
    ? selectedDateObj.toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : selectedDate;

  return (
    <div
      role="region"
      aria-label="Calendario interactivo de reservas"
      className="bg-stone-950 border border-stone-800 rounded-2xl p-5 shadow-lg select-none"
    >

      {/* Quick Select Buttons Strip */}
      <div className="mb-4 pb-4 border-b border-stone-800/80">
        <span className="text-[11px] text-stone-400 font-semibold uppercase tracking-wider block mb-2">
          Atajos rápidos de selección:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            type="button"
            disabled={isTodayMonday}
            onClick={() => selectDateAndSyncMonth(todayStr)}
            aria-pressed={selectedDate === todayStr}
            aria-label={isTodayMonday ? 'Hoy, lunes cerrado por descanso' : `Seleccionar hoy (${todayStr})`}
            title={isTodayMonday ? 'Lunes: Cerrado por descanso' : undefined}
            className={`py-2 px-3 rounded-xl border text-center transition-all flex items-center justify-center gap-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isTodayMonday
                ? 'bg-stone-900/80 border-rose-500/30 text-rose-300/90 cursor-not-allowed line-through'
                : selectedDate === todayStr
                ? 'bg-amber-400 text-stone-950 border-amber-400 font-bold shadow-xs'
                : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700 hover:text-white'
            }`}
          >
            <span>Hoy {isTodayMonday ? '(Cerrado)' : ''}</span>
            <span className="text-[10px] opacity-75 font-mono">({todayStr.slice(8)})</span>
          </button>

          <button
            type="button"
            disabled={isTomorrowMonday}
            onClick={() => selectDateAndSyncMonth(tomorrowStr)}
            aria-pressed={selectedDate === tomorrowStr}
            aria-label={isTomorrowMonday ? 'Mañana, lunes cerrado por descanso' : `Seleccionar mañana (${tomorrowStr})`}
            title={isTomorrowMonday ? 'Lunes: Cerrado por descanso' : undefined}
            className={`py-2 px-3 rounded-xl border text-center transition-all flex items-center justify-center gap-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isTomorrowMonday
                ? 'bg-stone-900/80 border-rose-500/30 text-rose-300/90 cursor-not-allowed line-through'
                : selectedDate === tomorrowStr
                ? 'bg-amber-400 text-stone-950 border-amber-400 font-bold shadow-xs'
                : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700 hover:text-white'
            }`}
          >
            <span>Mañana {isTomorrowMonday ? '(Cerrado)' : ''}</span>
            <span className="text-[10px] opacity-75 font-mono">({tomorrowStr.slice(8)})</span>
          </button>

          <button
            type="button"
            onClick={() => selectDateAndSyncMonth(dayAfterTomorrowStr)}
            aria-pressed={selectedDate === dayAfterTomorrowStr}
            aria-label={`Seleccionar fecha en 2 días (${dayAfterTomorrowStr})`}
            className={`py-2 px-3 rounded-xl border text-center transition-all flex items-center justify-center gap-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              selectedDate === dayAfterTomorrowStr
                ? 'bg-amber-400 text-stone-950 border-amber-400 font-bold shadow-xs'
                : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700 hover:text-white'
            }`}
          >
            <span>En 2 días</span>
          </button>

          <button
            type="button"
            onClick={() => selectDateAndSyncMonth(weekendStr)}
            aria-pressed={selectedDate === weekendStr}
            aria-label={`Seleccionar sábado próximo (${weekendStr})`}
            className={`py-2 px-3 rounded-xl border text-center transition-all flex items-center justify-center gap-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              selectedDate === weekendStr
                ? 'bg-amber-400 text-stone-950 border-amber-400 font-bold shadow-xs'
                : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700 hover:text-white'
            }`}
          >
            <span>Fin de Semana</span>
          </button>
        </div>
      </div>

      {/* Month Header Navigation */}
      <div className="flex items-center justify-between mb-3 px-1">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Mes anterior"
          className="p-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 transition-colors border border-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          title="Mes anterior"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="text-center" aria-live="polite">
          <span className="font-serif-display text-base font-bold text-stone-100 capitalize">
            {monthNames[currentMonth]} {currentYear}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Mes siguiente"
          className="p-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 transition-colors border border-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          title="Mes siguiente"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1 text-[11px] font-semibold text-stone-500 uppercase">
        {weekDayHeaders.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div ref={gridRef} className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Días del mes">
        {daysArray.map((item, idx) => {
          if (!item) {
            return <div key={`empty-${idx}`} className="h-9 sm:h-10" />;
          }

          const [y, m, d] = item.dateString.split('-').map(Number);
          const dayOfWeek = new Date(y, m - 1, d).getDay(); // 0 = Domingo, 1 = Lunes
          const isMonday = dayOfWeek === 1;

          const isSelected = item.dateString === selectedDate;
          const isPast = minDate ? item.dateString < minDate : item.dateString < todayStr;
          const isToday = item.dateString === todayStr;
          const isDisabled = isPast || isMonday;

          const dayStatusText = isMonday
            ? 'lunes cerrado por descanso'
            : isPast
            ? 'fecha pasada'
            : isSelected
            ? 'seleccionado'
            : 'disponible';

          return (
            <button
              key={item.dateString}
              type="button"
              data-day={item.dayNumber}
              disabled={isDisabled}
              onClick={() => onSelectDate(item.dateString)}
              onKeyDown={(e) => handleDayKeyDown(e, item.dayNumber)}
              aria-pressed={isSelected}
              aria-label={`${item.dayNumber} de ${monthNames[currentMonth]} de ${currentYear}, ${dayStatusText}`}
              title={isMonday ? 'Lunes: Cerrado por descanso de sala' : undefined}
              className={`h-9 sm:h-10 rounded-xl text-xs flex flex-col items-center justify-center relative transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-1 focus-visible:ring-offset-stone-950 ${
                isSelected
                  ? 'bg-amber-400 text-stone-950 font-bold ring-2 ring-amber-400/50 shadow-md scale-105'
                  : isPast
                  ? 'text-stone-600 opacity-40 cursor-not-allowed'
                  : isMonday
                  ? 'text-stone-400/75 bg-stone-900/40 border border-stone-800/40 cursor-not-allowed line-through'
                  : isToday
                  ? 'bg-stone-850 text-amber-300 border border-amber-500/40 hover:bg-stone-800 font-semibold'
                  : 'bg-stone-900/60 text-stone-300 hover:bg-stone-800 hover:text-white border border-stone-800/40'
              }`}
            >
              <span className="tabular-nums">{item.dayNumber}</span>
              {isToday && !isSelected && (
                <span className="w-1 h-1 rounded-full bg-amber-400 absolute bottom-1" />
              )}
            </button>
          );
        })}
      </div>

      {/* Schedule indicator guide */}
      <div className="mt-3.5 pt-2.5 border-t border-stone-800/60 text-[11px] text-stone-400 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span><strong className="text-stone-300">Almuerzo:</strong> Mar - Dom (12:30 - 15:30)</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span><strong className="text-stone-300">Cena:</strong> Mar - Sáb (19:00 - 23:00)</span>
        </span>
        <span className="flex items-center gap-1.5 text-rose-400/80">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
          <span><strong className="text-rose-400">Lunes:</strong> Cerrado</span>
        </span>
      </div>

      {/* Selected Date Indicator Banner */}
      <div className="mt-4 pt-3 border-t border-stone-800/80 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-amber-400" />
          <span className="text-stone-400">Día seleccionado:</span>
          <span className="text-amber-300 font-bold capitalize">
            {selectedDateFormatted}
          </span>
        </div>
        <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
          <Check className="w-3.5 h-3.5" />
          Activo
        </span>
      </div>

    </div>
  );
};