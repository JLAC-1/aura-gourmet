import {
  calculateTableStatusesForSlot,
  checkReservationConflict,
  generateReservationCode,
} from '../reservationService';
import { reservationReducer } from '../../context/ReservationContext';
import { INITIAL_TABLES } from '../../data/mockData';
import { ReservationData } from '../../types';

const sampleReservation: ReservationData = {
  id: 'res-test-1',
  code: 'RES-2026-TEST',
  customerName: 'Lucía Paredes',
  email: 'lucia@ejemplo.pe',
  phone: '+51 999 888 777',
  date: '2026-12-05',
  time: '20:00',
  shift: 'cena',
  guests: 2,
  tableId: 'tbl-1',
  tableNumber: 1,
  tableZone: 'Ventanales Panorámicos',
  tableCapacity: 2,
  status: 'confirmada',
  createdAt: '2026-11-21 18:00',
};

describe('Lógica de negocio de reservas y reducer global', () => {
  it('marca la mesa como reservada cuando existe una reserva confirmada para la fecha y turno', () => {
    const tables = calculateTableStatusesForSlot(
      INITIAL_TABLES,
      [sampleReservation],
      '2026-12-05',
      'cena'
    );

    const table1 = tables.find((t) => t.id === 'tbl-1');
    const table2 = tables.find((t) => t.id === 'tbl-2');

    expect(table1?.status).toBe('reservada');
    expect(table2?.status).toBe('disponible');
  });

  it('marca la mesa como ocupada cuando la reserva tiene estado en_mesa', () => {
    const activeSeated: ReservationData = { ...sampleReservation, status: 'en_mesa' };
    const tables = calculateTableStatusesForSlot(
      INITIAL_TABLES,
      [activeSeated],
      '2026-12-05',
      'cena'
    );

    const table1 = tables.find((t) => t.id === 'tbl-1');
    expect(table1?.status).toBe('ocupada');
  });

  it('detecta conflictos de doble reserva y libera la mesa si fue cancelada', () => {
    const conflict = checkReservationConflict(
      [sampleReservation],
      'tbl-1',
      '2026-12-05',
      'cena'
    );
    expect(conflict.hasConflict).toBe(true);

    const cancelled: ReservationData = { ...sampleReservation, status: 'cancelada' };
    const noConflict = checkReservationConflict(
      [cancelled],
      'tbl-1',
      '2026-12-05',
      'cena'
    );
    expect(noConflict.hasConflict).toBe(false);
  });

  it('genera códigos alfanuméricos válidos con el prefijo RES-2026-', () => {
    const code = generateReservationCode();
    expect(code).toMatch(/^RES-2026-[A-Z0-9]{4}$/);
  });

  it('actualiza correctamente el estado global mediante reservationReducer', () => {
    const addedState = reservationReducer([], {
      type: 'ADD_RESERVATION',
      payload: sampleReservation,
    });
    expect(addedState).toHaveLength(1);
    expect(addedState[0].status).toBe('confirmada');

    const updatedState = reservationReducer(addedState, {
      type: 'UPDATE_STATUS',
      payload: { reservationId: 'res-test-1', status: 'en_mesa' },
    });
    expect(updatedState[0].status).toBe('en_mesa');

    const cancelledState = reservationReducer(updatedState, {
      type: 'CANCEL_RESERVATION',
      payload: { reservationId: 'res-test-1' },
    });
    expect(cancelledState[0].status).toBe('cancelada');
  });
});