import { render, screen, fireEvent } from '@testing-library/react';
import { TableCard } from '../TableCard';
import { RestaurantTable } from '../../types';

const mockTable: RestaurantTable = {
  id: 'tbl-1',
  number: 1,
  capacity: 4,
  zone: 'ventanales',
  zoneName: 'Ventanales Panorámicos',
  status: 'disponible',
  x: 10,
  y: 20,
  shape: 'round',
  features: ['Vista al skyline'],
  description: 'Mesa junto al ventanal principal.',
};

describe('TableCard - Selección y validación de capacidad', () => {
  it('permite seleccionar una mesa disponible cuando la capacidad es suficiente', () => {
    const onSelect = jest.fn();

    render(
      <TableCard
        table={mockTable}
        isSelected={false}
        onSelect={onSelect}
        guestCount={2}
      />
    );

    expect(screen.getByText('Mesa 1')).toBeInTheDocument();
    expect(screen.getByText('Disponible')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Mesa 1'));
    expect(onSelect).toHaveBeenCalledWith(mockTable);
  });

  it('bloquea la selección cuando la mesa es muy pequeña para la cantidad de comensales', () => {
    const onSelect = jest.fn();

    render(
      <TableCard
        table={mockTable}
        isSelected={false}
        onSelect={onSelect}
        guestCount={6}
      />
    );

    expect(screen.getByText(/Capacidad para 4 p\. \(solicitó 6\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Mesa 1'));
    expect(onSelect).not.toHaveBeenCalled();
  });
});