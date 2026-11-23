import { useReservationContext } from '../context/ReservationContext';

/**
 * Hook de acceso al estado global de reservas (gestionado vía Context API + useReducer).
 */
export function useReservations() {
  return useReservationContext();
}