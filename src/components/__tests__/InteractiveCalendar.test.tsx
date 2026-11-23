import { render, screen, fireEvent } from '@testing-library/react';
import { InteractiveCalendar } from '../InteractiveCalendar';

describe('InteractiveCalendar - Accesibilidad y reglas de negocio', () => {
  it('deshabilita los días lunes por descanso del restaurante y permite seleccionar un sábado válido', () => {
    const handleSelectDate = jest.fn();

    render(
      <InteractiveCalendar
        selectedDate="2026-12-02"
        onSelectDate={handleSelectDate}
        minDate="2026-12-01"
      />
    );

    // 7 de diciembre de 2026 es lunes -> debe estar deshabilitado con aria-label descriptivo
    const mondayBtn = screen.getByRole('button', {
      name: /^7 de Diciembre de 2026, lunes cerrado por descanso/i,
    });
    expect(mondayBtn).toBeDisabled();

    // 5 de diciembre de 2026 es sábado -> debe estar habilitado y disparar onSelectDate
    const saturdayBtn = screen.getByRole('button', {
      name: /^5 de Diciembre de 2026, disponible/i,
    });
    expect(saturdayBtn).toBeEnabled();

    fireEvent.click(saturdayBtn);
    expect(handleSelectDate).toHaveBeenCalledWith('2026-12-05');
  });

  it('permite navegar entre meses con los botones accesibles de mes anterior y siguiente', () => {
    render(
      <InteractiveCalendar
        selectedDate="2026-11-21"
        onSelectDate={jest.fn()}
        minDate="2026-11-21"
      />
    );

    expect(screen.getByText(/Noviembre 2026/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mes siguiente/i }));
    expect(screen.getByText(/Diciembre 2026/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mes anterior/i }));
    expect(screen.getByText(/Noviembre 2026/i)).toBeInTheDocument();
  });
});