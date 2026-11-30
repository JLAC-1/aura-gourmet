import { render, screen } from '@testing-library/react';
import { menuReducer } from '../ReservationContext';
import { Menu } from '../../pages/Menu';
import { MenuItem } from '../../types';

const SAMPLE_ITEMS: MenuItem[] = [
  {
    id: 'm-1',
    name: 'Ceviche Clásico de Lenguado',
    category: 'entradas',
    description: 'Pesca fresca del día con leche de tigre artesanal.',
    price: 45,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    status: 'activo',
  },
  {
    id: 'm-2',
    name: 'Lomo Saltado al Wok',
    category: 'principales',
    description: 'Lomo fino flambeado al pisco con papas amarillas.',
    price: 62,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    status: 'activo',
  },
];

describe('CRUD de Platos (Carta / Menú)', () => {
  test('permite agregar, modificar, desactivar y eliminar platos en menuReducer', () => {
    const newDish: MenuItem = {
      id: 'm-3',
      name: 'Suspiro a la Limeña',
      category: 'postres',
      description: 'Manjar blanco tradicional con merengue al oporto.',
      price: 28,
      image: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=800&q=80',
      status: 'activo',
    };

    const addedState = menuReducer(SAMPLE_ITEMS, { type: 'ADD_DISH', payload: newDish });
    expect(addedState).toHaveLength(3);
    expect(addedState[0].name).toBe('Suspiro a la Limeña');

    const updatedState = menuReducer(addedState, {
      type: 'UPDATE_DISH',
      payload: { ...newDish, price: 32 },
    });
    expect(updatedState.find((d) => d.id === 'm-3')?.price).toBe(32);

    const toggledState = menuReducer(updatedState, {
      type: 'TOGGLE_DISH_STATUS',
      payload: { dishId: 'm-2' },
    });
    expect(toggledState.find((d) => d.id === 'm-2')?.status).toBe('inactivo');

    const deletedState = menuReducer(toggledState, {
      type: 'DELETE_DISH',
      payload: { dishId: 'm-1' },
    });
    expect(deletedState).toHaveLength(2);
    expect(deletedState.find((d) => d.id === 'm-1')).toBeUndefined();
  });

  test('la Carta pública oculta platos inactivos y muestra los platos activos', () => {
    const itemsWithInactive: MenuItem[] = [
      SAMPLE_ITEMS[0],
      { ...SAMPLE_ITEMS[1], status: 'inactivo' },
    ];

    render(
      <Menu
        menuItems={itemsWithInactive}
        onSelectDishForReservation={jest.fn()}
        onGoToReservations={jest.fn()}
      />
    );

    expect(screen.getByText('Ceviche Clásico de Lenguado')).toBeInTheDocument();
    expect(screen.queryByText('Lomo Saltado al Wok')).not.toBeInTheDocument();
  });
});