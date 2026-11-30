/**
 * Formatea una fecha a YYYY-MM-DD usando la zona horaria local del navegador
 * (evita el desfase de día que ocurre por las noches al usar toISOString en UTC).
 */
export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalDateString(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return formatLocalDate(d);
}

/**
 * Convierte una hora HH:MM (ej. "13:30") a minutos desde medianoche.
 */
export function parseTimeToMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(':').map(Number);
  if (isNaN(hh) || isNaN(mm)) return -1;
  return hh * 60 + mm;
}

/**
 * Indica si un horario ya venció para la fecha elegida respecto a la hora actual.
 * Solo aplica bloqueo horario cuando la fecha seleccionada es hoy.
 */
export function isTimeSlotPastForDate(
  dateStr: string,
  timeStr: string,
  now: Date = new Date()
): boolean {
  if (!dateStr || dateStr !== formatLocalDate(now)) return false;
  const slotMinutes = parseTimeToMinutes(timeStr);
  if (slotMinutes < 0) return false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return slotMinutes <= currentMinutes;
}

/**
 * Devuelve los horarios realmente disponibles para una fecha y turno considerando:
 * - Lunes cerrado todo el día
 * - Domingos solo almuerzo (sin cena)
 * - Si la fecha es hoy, descarta horas ya vencidas según el reloj actual
 */
export function getAvailableSlotsForDateAndShift(
  dateStr: string,
  shift: 'almuerzo' | 'cena',
  slotsMap: Record<'almuerzo' | 'cena', string[]>,
  now: Date = new Date()
): string[] {
  if (!dateStr) return [];
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return [];

  const dayOfWeek = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  if (dayOfWeek === 1) return []; // Lunes cerrado
  if (dayOfWeek === 0 && shift === 'cena') return []; // Domingos sin cena

  return (slotsMap[shift] || []).filter(
    (slot) => !isTimeSlotPastForDate(dateStr, slot, now)
  );
}

/**
 * Calcula la fecha, turno y horario inicial válido más próximo desde ahora.
 */
export function getNextAvailableBookingSlot(
  slotsMap: Record<'almuerzo' | 'cena', string[]>,
  now: Date = new Date()
): { date: string; shift: 'almuerzo' | 'cena'; time: string } {
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const dateStr = formatLocalDate(candidate);
    const dayOfWeek = candidate.getDay();

    if (dayOfWeek === 1) continue; // Lunes cerrado

    const dinnerSlots = getAvailableSlotsForDateAndShift(dateStr, 'cena', slotsMap, now);
    const lunchSlots = getAvailableSlotsForDateAndShift(dateStr, 'almuerzo', slotsMap, now);

    // Martes a sábado: prioriza cena si sigue disponible; si no, almuerzo si sigue disponible
    if (dayOfWeek !== 0 && dinnerSlots.length > 0) {
      return {
        date: dateStr,
        shift: 'cena',
        time: dinnerSlots.includes('20:00') ? '20:00' : dinnerSlots[0],
      };
    }

    if (lunchSlots.length > 0) {
      return {
        date: dateStr,
        shift: 'almuerzo',
        time: lunchSlots.includes('13:30') ? '13:30' : lunchSlots[0],
      };
    }
  }

  return {
    date: formatLocalDate(now),
    shift: 'almuerzo',
    time: '13:30',
  };
}