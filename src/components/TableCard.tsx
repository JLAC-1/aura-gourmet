import React from 'react';
import { RestaurantTable } from '../types';
import { Users, CheckCircle2, Lock, Clock,  } from 'lucide-react';

interface TableCardProps {
  table: RestaurantTable;
  isSelected: boolean;
  onSelect: (table: RestaurantTable) => void;
  guestCount?: number;
}

export const TableCard: React.FC<TableCardProps> = React.memo(({
  table,
  isSelected,
  onSelect,
  guestCount = 2,
}) => {
  const isAvailable = table.status === 'disponible';
  const isReserved = table.status === 'reservada';
  const fitsGuests = !guestCount || table.capacity >= guestCount;

  // Status visual styles (without pill clutter, explicit accessible status labels)
  const getStatusBadge = () => {
    if (isAvailable) {
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
          Disponible
        </span>
      );
    }
    if (isReserved) {
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          Reservada
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5 text-xs font-semibold text-rose-400">
        <Lock className="w-3.5 h-3.5 text-rose-400" />
        Ocupada
      </span>
    );
  };

  const getCardBorder = () => {
    if (isSelected) return 'border-amber-400 ring-2 ring-amber-400/40 bg-stone-800/90 shadow-md';
    if (!isAvailable) return 'border-stone-800/80 bg-stone-900/40 opacity-75';
    return 'border-stone-800 bg-stone-900 hover:border-stone-600 hover:bg-stone-850';
  };

  return (
    <div
      onClick={() => {
        if (isAvailable && fitsGuests) {
          onSelect(table);
        }
      }}
      className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer relative flex flex-col justify-between ${getCardBorder()} ${
        !isAvailable || !fitsGuests ? 'cursor-not-allowed' : ''
      }`}
    >
      <div>
        {/* Top line: Table Number & Status */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-stone-100 font-serif-display">
              Mesa {table.number}
            </span>
            {table.zone === 'vip' && (
              <span className="text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded uppercase font-semibold">
                VIP
              </span>
            )}
          </div>
          {getStatusBadge()}
        </div>

        {/* Location & Details */}
        <div className="text-xs text-stone-400 space-y-1 mb-3">
          <p className="flex items-center gap-1.5">
            <span className="text-stone-500">Ubicación:</span>
            <span className="text-stone-300 font-medium">{table.zoneName}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-stone-500">Capacidad:</span>
            <span className="text-stone-200 font-semibold tabular-nums">
              {table.capacity} personas
            </span>
          </p>
          {table.description && (
            <p className="text-[11px] text-stone-400 italic line-clamp-2 pt-1 border-t border-stone-800/60">
              {table.description}
            </p>
          )}
        </div>

        {/* Guest capacity warning if table is too small */}
        {!fitsGuests && isAvailable && (
          <p className="text-[11px] text-amber-400/90 bg-amber-500/10 p-1.5 rounded mb-2">
            Capacidad para {table.capacity} p. (solicitó {guestCount})
          </p>
        )}
      </div>

      {/* Action / Selection indicator */}
      <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between text-xs">
        <span className="text-[11px] text-stone-500">
          Forma: {table.shape === 'round' ? 'Redonda' : table.shape === 'booth' ? 'Booth VIP' : 'Rectangular'}
        </span>

        {isSelected ? (
          <span className="flex items-center gap-1 font-semibold text-amber-400">
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
            Seleccionada
          </span>
        ) : isAvailable ? (
          <span className={`font-medium ${fitsGuests ? 'text-amber-300 group-hover:text-amber-200' : 'text-stone-500'}`}>
            {fitsGuests ? 'Elegir mesa →' : 'Muy pequeña'}
          </span>
        ) : (
          <span className="text-stone-500 text-[11px]">No disponible</span>
        )}
      </div>
    </div>
  );
});

TableCard.displayName = 'TableCard';