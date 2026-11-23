/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useReducer, useState, useEffect, useMemo, useCallback } from 'react';
import { RestaurantTable, ReservationData, SelectedDishItem, PaymentData } from '../types';
import { INITIAL_TABLES, INITIAL_RESERVATIONS } from '../data/mockData';
import {
  calculateTableStatusesForSlot,
  checkReservationConflict,
  generateReservationCode,
} from '../services/reservationService';
import { formatLocalDate } from '../utils/dateUtils';

// 1. Definición de Acciones para el Reducer (Patrón Unidireccional)
export type ReservationAction =
  | { type: 'ADD_RESERVATION'; payload: ReservationData }
  | { type: 'UPDATE_STATUS'; payload: { reservationId: string; status: ReservationData['status'] } }
  | { type: 'CANCEL_RESERVATION'; payload: { reservationId: string } }
  | { type: 'REASSIGN_TABLE'; payload: { reservationId: string; table: RestaurantTable; reason?: string } }
  | { type: 'RESET_ALL'; payload: ReservationData[] };

const STORAGE_KEY = 'aura_gourmet_reservations';

// Función inicializadora para cargar reservas guardadas o usar las iniciales
function initReservations(): ReservationData[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback automático a datos iniciales
  }
  return INITIAL_RESERVATIONS;
}

// 2. Reducer Puro (Centraliza toda mutación del estado de reservas)
export function reservationReducer(
  state: ReservationData[],
  action: ReservationAction
): ReservationData[] {
  switch (action.type) {
    case 'ADD_RESERVATION':
      return [action.payload, ...state];

    case 'UPDATE_STATUS':
      return state.map((r) =>
        r.id === action.payload.reservationId ? { ...r, status: action.payload.status } : r
      );

    case 'CANCEL_RESERVATION':
      return state.map((r) =>
        r.id === action.payload.reservationId ? { ...r, status: 'cancelada' } : r
      );

    case 'REASSIGN_TABLE': {
      const { reservationId, table, reason } = action.payload;
      return state.map((r) => {
        if (r.id === reservationId) {
          return {
            ...r,
            tableId: table.id,
            tableNumber: table.number,
            tableZone: table.zoneName,
            tableCapacity: table.capacity,
            notes: reason
              ? `${r.notes ? r.notes + ' | ' : ''}Traspaso a Mesa #${table.number}: ${reason}`
              : r.notes,
          };
        }
        return r;
      });
    }

    case 'RESET_ALL':
      return action.payload;

    default:
      return state;
  }
}

export interface CreateReservationInput {
  customerName: string;
  email: string;
  phone: string;
  notes?: string;
  date: string;
  time: string;
  shift: 'almuerzo' | 'cena';
  guests: number;
  tableId: string;
  selectedDishes?: SelectedDishItem[];
  payment?: PaymentData;
}

export interface ReservationStats {
  totalTables: number;
  disponibles: number;
  reservadas: number;
  ocupadas: number;
  occupancyPercentage: number;
  activeReservationsCount: number;
}

export interface ReservationContextType {
  reservations: ReservationData[];
  tables: RestaurantTable[];
  stats: ReservationStats;
  selectedDate: string;
  setSelectedDate: React.Dispatch<React.SetStateAction<string>>;
  selectedShift: 'almuerzo' | 'cena';
  setSelectedShift: React.Dispatch<React.SetStateAction<'almuerzo' | 'cena'>>;
  selectedTime: string;
  setSelectedTime: React.Dispatch<React.SetStateAction<string>>;
  selectedGuests: number;
  setSelectedGuests: React.Dispatch<React.SetStateAction<number>>;
  selectedZone: string;
  setSelectedZone: React.Dispatch<React.SetStateAction<string>>;
  selectedTableId: string | null;
  setSelectedTableId: React.Dispatch<React.SetStateAction<string | null>>;
  selectedTable: RestaurantTable | null;
  createReservation: (data: CreateReservationInput) => {
    success: boolean;
    reservation?: ReservationData;
    error?: string;
  };
  updateReservationStatus: (
    reservationId: string,
    newStatus: 'confirmada' | 'en_mesa' | 'completada' | 'cancelada'
  ) => void;
  cancelReservation: (reservationId: string) => void;
  reassignReservationTable: (
    reservationId: string,
    newTableId: string,
    reason?: string
  ) => boolean;
  resetToInitialData: () => void;
  notification: { message: string; type: 'success' | 'error' | 'info' } | null;
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => () => void;
}

// 3. Creación del Contexto Global
export const ReservationContext = createContext<ReservationContextType | undefined>(undefined);

// 4. Provider Global que envuelve la aplicación
export const ReservationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reservations, dispatch] = useReducer(reservationReducer, undefined, initReservations);

  // Sincronizar con localStorage ante cualquier cambio en el reducer
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [reservations]);

  const [baseTables] = useState<RestaurantTable[]>(INITIAL_TABLES);

  // Fecha inicial inteligente (si hoy es lunes, salta a martes)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    if (d.getDay() === 1) {
      d.setDate(d.getDate() + 1);
    }
    return formatLocalDate(d);
  });

  // Turno inicial inteligente (si hoy es domingo, selecciona almuerzo)
  const [selectedShift, setSelectedShift] = useState<'almuerzo' | 'cena'>(() => {
    const d = new Date();
    if (d.getDay() === 0) return 'almuerzo';
    return 'cena';
  });

  const [selectedTime, setSelectedTime] = useState<string>(() => {
    const d = new Date();
    if (d.getDay() === 0) return '13:30';
    return '20:00';
  });

  const [selectedGuests, setSelectedGuests] = useState<number>(2);
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  const showNotification = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      setNotification({ message, type });
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4500);
      return () => clearTimeout(timer);
    },
    []
  );

  // Recalcular estado dinámico de mesas (memorizado para máximo rendimiento)
  const computedTables = useMemo(() => {
    return calculateTableStatusesForSlot(
      baseTables,
      reservations,
      selectedDate,
      selectedShift
    );
  }, [baseTables, reservations, selectedDate, selectedShift]);

  // Limpiar mesa seleccionada si deja de estar disponible al cambiar fecha/turno
  useEffect(() => {
    if (!selectedTableId) return;
    const currentSelectedTable = computedTables.find((t) => t.id === selectedTableId);
    if (currentSelectedTable && currentSelectedTable.status !== 'disponible') {
      const timer = setTimeout(() => {
        setSelectedTableId(null);
        showNotification(
          `La mesa ${currentSelectedTable.number} no está disponible para la fecha/horario seleccionado. Por favor elija otra mesa.`,
          'info'
        );
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [selectedDate, selectedShift, computedTables, selectedTableId, showNotification]);

  const selectedTable = useMemo(() => {
    return computedTables.find((t) => t.id === selectedTableId) || null;
  }, [computedTables, selectedTableId]);

  const stats = useMemo<ReservationStats>(() => {
    const totalTables = computedTables.length;
    const disponibles = computedTables.filter((t) => t.status === 'disponible').length;
    const reservadas = computedTables.filter((t) => t.status === 'reservada').length;
    const ocupadas = computedTables.filter((t) => t.status === 'ocupada').length;
    const occupancyPercentage = Math.round(((totalTables - disponibles) / totalTables) * 100);
    const activeReservationsCount = reservations.filter((r) => r.status !== 'cancelada').length;

    return {
      totalTables,
      disponibles,
      reservadas,
      ocupadas,
      occupancyPercentage,
      activeReservationsCount,
    };
  }, [computedTables, reservations]);

  const createReservation = useCallback(
    (
      data: CreateReservationInput
    ): { success: boolean; reservation?: ReservationData; error?: string } => {
      const targetTable = computedTables.find((t) => t.id === data.tableId);
      if (!targetTable) {
        return { success: false, error: 'Mesa no encontrada en el restaurante.' };
      }

      // Validación de horarios: lunes cerrado y domingo solo almuerzo
      const [y, m, d] = data.date.split('-').map(Number);
      const dayOfWeek = new Date(y, m - 1, d).getDay();
      if (dayOfWeek === 1) {
        return {
          success: false,
          error: 'El restaurante permanece cerrado los lunes por descanso de sala y cocina.',
        };
      }
      if (dayOfWeek === 0 && data.shift === 'cena') {
        return {
          success: false,
          error:
            'Los domingos únicamente atendemos en turno Almuerzo (12:30 a 15:30 hrs). El turno Cena opera de martes a sábado.',
        };
      }

      if (data.guests > targetTable.capacity) {
        return {
          success: false,
          error: `La mesa seleccionada tiene capacidad para ${targetTable.capacity} personas, pero solicitó para ${data.guests}.`,
        };
      }

      const { hasConflict, conflictingReservation } = checkReservationConflict(
        reservations,
        data.tableId,
        data.date,
        data.shift
      );

      if (hasConflict) {
        return {
          success: false,
          error: `Conflicto de horario: La mesa ${targetTable.number} ya se encuentra reservada para ${data.date} (${data.shift}). Código previo: ${conflictingReservation?.code}.`,
        };
      }

      const newReservation: ReservationData = {
        id: `res-${Date.now()}`,
        code: generateReservationCode(),
        customerName: data.customerName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        notes: data.notes?.trim() || '',
        date: data.date,
        time: data.time,
        shift: data.shift,
        guests: data.guests,
        tableId: targetTable.id,
        tableNumber: targetTable.number,
        tableZone: targetTable.zoneName,
        tableCapacity: targetTable.capacity,
        status: 'confirmada',
        createdAt: new Date().toLocaleString('es-PE', {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
        selectedDishes: data.selectedDishes || [],
        payment: data.payment,
      };

      dispatch({ type: 'ADD_RESERVATION', payload: newReservation });
      showNotification(
        `¡Reserva ${newReservation.code} confirmada con éxito! Mesa ${newReservation.tableNumber} asignada.`,
        'success'
      );
      return { success: true, reservation: newReservation };
    },
    [computedTables, reservations, showNotification]
  );

  const updateReservationStatus = useCallback(
    (reservationId: string, newStatus: 'confirmada' | 'en_mesa' | 'completada' | 'cancelada') => {
      dispatch({ type: 'UPDATE_STATUS', payload: { reservationId, status: newStatus } });
      showNotification(`Estado de reserva actualizado a "${newStatus.replace('_', ' ')}".`, 'info');
    },
    [showNotification]
  );

  const cancelReservation = useCallback(
    (reservationId: string) => {
      dispatch({ type: 'CANCEL_RESERVATION', payload: { reservationId } });
      showNotification('La reserva ha sido cancelada y la mesa ha quedado liberada.', 'info');
    },
    [showNotification]
  );

  const reassignReservationTable = useCallback(
    (reservationId: string, newTableId: string, reason?: string) => {
      const targetTable = computedTables.find((t) => t.id === newTableId);
      if (!targetTable) {
        showNotification('Error: Mesa de destino no encontrada.', 'error');
        return false;
      }

      dispatch({
        type: 'REASSIGN_TABLE',
        payload: { reservationId, table: targetTable, reason },
      });
      showNotification(
        `Reserva reasignada exitosamente a la Mesa #${targetTable.number}.`,
        'success'
      );
      return true;
    },
    [computedTables, showNotification]
  );

  const resetToInitialData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar
    }
    dispatch({ type: 'RESET_ALL', payload: INITIAL_RESERVATIONS });
    setSelectedTableId(null);
    showNotification('Datos de demostración restablecidos a los valores iniciales.', 'info');
  }, [showNotification]);

  const contextValue = useMemo<ReservationContextType>(
    () => ({
      reservations,
      tables: computedTables,
      stats,
      selectedDate,
      setSelectedDate,
      selectedShift,
      setSelectedShift,
      selectedTime,
      setSelectedTime,
      selectedGuests,
      setSelectedGuests,
      selectedZone,
      setSelectedZone,
      selectedTableId,
      setSelectedTableId,
      selectedTable,
      createReservation,
      updateReservationStatus,
      cancelReservation,
      reassignReservationTable,
      resetToInitialData,
      notification,
      showNotification,
    }),
    [
      reservations,
      computedTables,
      stats,
      selectedDate,
      selectedShift,
      selectedTime,
      selectedGuests,
      selectedZone,
      selectedTableId,
      selectedTable,
      createReservation,
      updateReservationStatus,
      cancelReservation,
      reassignReservationTable,
      resetToInitialData,
      notification,
      showNotification,
    ]
  );

  return (
    <ReservationContext.Provider value={contextValue}>
      {children}
    </ReservationContext.Provider>
  );
};

// 5. Hook personalizado para consumir el contexto de forma segura
export function useReservationContext(): ReservationContextType {
  const context = useContext(ReservationContext);
  if (!context) {
    throw new Error('useReservationContext debe usarse dentro de un <ReservationProvider>');
  }
  return context;
}