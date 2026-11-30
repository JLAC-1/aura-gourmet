/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useReducer, useState, useEffect, useMemo, useCallback } from 'react';
import { RestaurantTable, ReservationData, SelectedDishItem, PaymentData, MenuItem } from '../types';
import { INITIAL_TABLES, INITIAL_RESERVATIONS, MENU_ITEMS, TIME_SLOTS } from '../data/mockData';
import {
  calculateTableStatusesForSlot,
  checkReservationConflict,
  generateReservationCode,
} from '../services/reservationService';
import {
  isApiConfigured,
  apiFetchDishes,
  apiCreateDish,
  apiUpdateDish,
  apiDeleteDish,
  apiFetchReservations,
  apiCreateReservation,
  apiUpdateReservation,
} from '../services/apiService';
import { getNextAvailableBookingSlot } from '../utils/dateUtils';

// 1. Definición de Acciones para los Reducers (Patrón Unidireccional)
export type ReservationAction =
  | { type: 'SET_RESERVATIONS'; payload: ReservationData[] }
  | { type: 'ADD_RESERVATION'; payload: ReservationData }
  | { type: 'UPDATE_STATUS'; payload: { reservationId: string; status: ReservationData['status'] } }
  | { type: 'CANCEL_RESERVATION'; payload: { reservationId: string } }
  | { type: 'REASSIGN_TABLE'; payload: { reservationId: string; table: RestaurantTable; reason?: string } }
  | { type: 'RESET_ALL'; payload: ReservationData[] };

export type MenuAction =
  | { type: 'SET_MENU'; payload: MenuItem[] }
  | { type: 'ADD_DISH'; payload: MenuItem }
  | { type: 'UPDATE_DISH'; payload: MenuItem }
  | { type: 'TOGGLE_DISH_STATUS'; payload: { dishId: string } }
  | { type: 'DELETE_DISH'; payload: { dishId: string } }
  | { type: 'RESET_MENU'; payload: MenuItem[] };

const STORAGE_KEY = 'aura_gourmet_reservations';
const MENU_STORAGE_KEY = 'aura_gourmet_menu_items';

function getDefaultMenuItems(): MenuItem[] {
  return MENU_ITEMS.map((item) => ({
    ...item,
    status: item.status ?? 'activo',
  }));
}

function initMenuItems(): MenuItem[] {
  try {
    const saved = localStorage.getItem(MENU_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback automático a carta inicial
  }
  return getDefaultMenuItems();
}

export function menuReducer(state: MenuItem[], action: MenuAction): MenuItem[] {
  switch (action.type) {
    case 'SET_MENU':
      return action.payload;

    case 'ADD_DISH':
      return [action.payload, ...state];

    case 'UPDATE_DISH':
      return state.map((dish) => (dish.id === action.payload.id ? action.payload : dish));

    case 'TOGGLE_DISH_STATUS':
      return state.map((dish) =>
        dish.id === action.payload.dishId
          ? { ...dish, status: dish.status === 'inactivo' ? 'activo' : 'inactivo' }
          : dish
      );

    case 'DELETE_DISH':
      return state.filter((dish) => dish.id !== action.payload.dishId);

    case 'RESET_MENU':
      return action.payload;

    default:
      return state;
  }
}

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
    case 'SET_RESERVATIONS':
      return action.payload;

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
  menuItems: MenuItem[];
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
  addDish: (dish: Omit<MenuItem, 'id'>) => MenuItem;
  updateDish: (dish: MenuItem) => void;
  toggleDishStatus: (dishId: string) => 'activo' | 'inactivo';
  deleteDish: (dishId: string) => void;
  resetToInitialData: () => void;
  notification: { message: string; type: 'success' | 'error' | 'info' } | null;
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => () => void;
}

// 3. Creación del Contexto Global
export const ReservationContext = createContext<ReservationContextType | undefined>(undefined);

// 4. Provider Global que envuelve la aplicación
export const ReservationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reservations, dispatch] = useReducer(reservationReducer, undefined, initReservations);
  const [menuItems, menuDispatch] = useReducer(menuReducer, undefined, initMenuItems);

  // Sincronizar reservas con localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [reservations]);

  // Sincronizar carta de platos con localStorage
  useEffect(() => {
    try {
      localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(menuItems));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [menuItems]);

  // Hidratar desde API propia (PHP/MySQL o Node.js) si está configurada y activa
  useEffect(() => {
    if (!isApiConfigured()) return;
    let cancelled = false;

    const hydrateFromApi = async () => {
      const [remoteDishes, remoteReservations] = await Promise.all([
        apiFetchDishes(),
        apiFetchReservations(),
      ]);

      if (cancelled) return;

      if (remoteDishes && remoteDishes.length > 0) {
        menuDispatch({ type: 'SET_MENU', payload: remoteDishes });
      }
      if (remoteReservations && remoteReservations.length > 0) {
        dispatch({ type: 'SET_RESERVATIONS', payload: remoteReservations });
      }
    };

    void hydrateFromApi();
    return () => {
      cancelled = true;
    };
  }, []);

  const [baseTables] = useState<RestaurantTable[]>(INITIAL_TABLES);

  const initialBookingSlot = useMemo(() => getNextAvailableBookingSlot(TIME_SLOTS), []);

  // Fecha, turno y hora inicial inteligente (evita arrancar en lunes cerrado o turnos ya vencidos hoy)
  const [selectedDate, setSelectedDate] = useState<string>(initialBookingSlot.date);
  const [selectedShift, setSelectedShift] = useState<'almuerzo' | 'cena'>(initialBookingSlot.shift);
  const [selectedTime, setSelectedTime] = useState<string>(initialBookingSlot.time);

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
      void apiCreateReservation(newReservation);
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
      void apiUpdateReservation(reservationId, { status: newStatus });
      showNotification(`Estado de reserva actualizado a "${newStatus.replace('_', ' ')}".`, 'info');
    },
    [showNotification]
  );

  const cancelReservation = useCallback(
    (reservationId: string) => {
      dispatch({ type: 'CANCEL_RESERVATION', payload: { reservationId } });
      void apiUpdateReservation(reservationId, { status: 'cancelada' });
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
      void apiUpdateReservation(reservationId, {
        tableId: targetTable.id,
        tableNumber: targetTable.number,
        tableZone: targetTable.zoneName,
        tableCapacity: targetTable.capacity,
      });
      showNotification(
        `Reserva reasignada exitosamente a la Mesa #${targetTable.number}.`,
        'success'
      );
      return true;
    },
    [computedTables, showNotification]
  );

  const addDish = useCallback(
    (dishInput: Omit<MenuItem, 'id'>): MenuItem => {
      const newDish: MenuItem = {
        ...dishInput,
        id: `m-custom-${Date.now()}`,
        status: dishInput.status ?? 'activo',
        prepTime: dishInput.prepTime || '20 min',
      };
      menuDispatch({ type: 'ADD_DISH', payload: newDish });
      void apiCreateDish(newDish);
      showNotification(`Plato "${newDish.name}" agregado a la Carta.`, 'success');
      return newDish;
    },
    [showNotification]
  );

  const updateDish = useCallback(
    (dish: MenuItem) => {
      menuDispatch({ type: 'UPDATE_DISH', payload: dish });
      void apiUpdateDish(dish);
      showNotification(`Plato "${dish.name}" actualizado en la Carta.`, 'success');
    },
    [showNotification]
  );

  const toggleDishStatus = useCallback(
    (dishId: string): 'activo' | 'inactivo' => {
      const existing = menuItems.find((d) => d.id === dishId);
      const nextStatus: 'activo' | 'inactivo' =
        existing?.status === 'inactivo' ? 'activo' : 'inactivo';
      menuDispatch({ type: 'TOGGLE_DISH_STATUS', payload: { dishId } });
      if (existing) {
        void apiUpdateDish({ ...existing, status: nextStatus });
      }
      showNotification(
        nextStatus === 'activo'
          ? `Plato "${existing?.name || ''}" habilitado en la Carta.`
          : `Plato "${existing?.name || ''}" retirado temporalmente de la Carta.`,
        'info'
      );
      return nextStatus;
    },
    [menuItems, showNotification]
  );

  const deleteDish = useCallback(
    (dishId: string) => {
      const existing = menuItems.find((d) => d.id === dishId);
      menuDispatch({ type: 'DELETE_DISH', payload: { dishId } });
      void apiDeleteDish(dishId);
      showNotification(`Plato "${existing?.name || ''}" eliminado de la Carta.`, 'info');
    },
    [menuItems, showNotification]
  );

  const resetToInitialData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(MENU_STORAGE_KEY);
    } catch {
      // Ignorar
    }
    dispatch({ type: 'RESET_ALL', payload: INITIAL_RESERVATIONS });
    menuDispatch({ type: 'RESET_MENU', payload: getDefaultMenuItems() });
    setSelectedTableId(null);
    showNotification('Datos de demostración restablecidos a los valores iniciales.', 'info');
  }, [showNotification]);

  const contextValue = useMemo<ReservationContextType>(
    () => ({
      reservations,
      tables: computedTables,
      menuItems,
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
      addDish,
      updateDish,
      toggleDishStatus,
      deleteDish,
      resetToInitialData,
      notification,
      showNotification,
    }),
    [
      reservations,
      computedTables,
      menuItems,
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
      addDish,
      updateDish,
      toggleDishStatus,
      deleteDish,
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