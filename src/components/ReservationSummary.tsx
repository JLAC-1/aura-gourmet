import React from 'react';
import { ReservationData } from '../types';
import {
  CheckCircle2,
  Calendar,
  Clock,
  Users,
  Ticket,
  Download,
  ArrowRight,
  CreditCard,
  Utensils,
} from 'lucide-react';

interface ReservationSummaryProps {
  reservation: ReservationData;
  onNewReservation: () => void;
  onGoHome: () => void;
  onGoAdmin: () => void;
}

export const ReservationSummary: React.FC<ReservationSummaryProps> = ({
  reservation,
  onNewReservation,
  onGoAdmin,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const payment = reservation.payment;
  const hasDishes = reservation.selectedDishes && reservation.selectedDishes.length > 0;

  return (
    <div className="max-w-2xl mx-auto bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-2xl print:bg-white print:border-stone-300 print:shadow-none print:text-stone-900">
      {/* Success Header banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-amber-950/40 p-6 sm:p-8 text-center border-b border-stone-800 print:bg-none print:bg-stone-50 print:border-stone-300 print:p-3">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500/60 flex items-center justify-center mx-auto mb-4 text-emerald-400 print:w-8 print:h-8 print:mb-1 print:text-emerald-700 print:border-emerald-600">
          <CheckCircle2 className="w-9 h-9 print:w-5 print:h-5" />
        </div>
        <span className="text-xs font-semibold text-emerald-400 tracking-wider uppercase block mb-1 print:text-[10px] print:mb-0.5 print:text-emerald-700">
          ¡Reserva y Garantía Confirmadas Exitosamente!
        </span>
        <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-100 print:text-lg print:text-stone-900">
          Esperamos su visita en Aura Gourmet
        </h2>
        <p className="text-xs text-stone-400 mt-2 max-w-md mx-auto print:text-[11px] print:text-stone-600 print:mt-0.5">
          Su mesa ha quedado bloqueada en el plano interactivo y su depósito de garantía ha sido afianzado mediante tarjeta.
        </p>
      </div>

      {/* Ticket / Voucher Body */}
      <div className="p-6 sm:p-8 space-y-6 print:p-3 print:space-y-2">
        
        {/* Code & Customer Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-stone-950 border border-stone-800 gap-4 print:bg-stone-50 print:border-stone-300 print:p-2.5 print:flex-row">
          <div>
            <span className="text-[11px] text-stone-500 uppercase tracking-wider block print:text-[10px] print:text-stone-600">
              Código de Confirmación
            </span>
            <span className="text-xl sm:text-2xl font-mono font-bold text-amber-400 tracking-wider print:text-lg print:text-amber-700">
              {reservation.code}
            </span>
          </div>
          <div className="text-center sm:text-right print:text-right">
            <span className="text-[11px] text-stone-500 uppercase tracking-wider block print:text-[10px] print:text-stone-600">
              Titular de la Reserva
            </span>
            <span className="text-sm font-semibold text-stone-200 print:text-stone-900">
              {reservation.customerName}
            </span>
          </div>
        </div>

        {/* Detailed Grid: Table, Time, Guests */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs print:grid-cols-2 print:gap-2">
          <div className="p-3.5 rounded-xl bg-stone-950/60 border border-stone-800/80 print:bg-white print:border-stone-300 print:p-2">
            <span className="text-stone-500 flex items-center gap-1.5 mb-1 print:text-[11px] print:mb-0.5 print:text-stone-600">
              <Calendar className="w-3.5 h-3.5 text-amber-400 print:text-amber-700" />
              Fecha y Turno
            </span>
            <p className="text-stone-200 font-semibold text-sm print:text-xs print:text-stone-900">
              {reservation.date} · {reservation.shift === 'cena' ? 'Cena Gourmet' : 'Almuerzo'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-950/60 border border-stone-800/80 print:bg-white print:border-stone-300 print:p-2">
            <span className="text-stone-500 flex items-center gap-1.5 mb-1 print:text-[11px] print:mb-0.5 print:text-stone-600">
              <Clock className="w-3.5 h-3.5 text-amber-400 print:text-amber-700" />
              Hora de Llegada
            </span>
            <p className="text-stone-200 font-semibold text-sm print:text-xs print:text-stone-900">
              {reservation.time} hrs
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-950/60 border border-stone-800/80 print:bg-white print:border-stone-300 print:p-2">
            <span className="text-stone-500 flex items-center gap-1.5 mb-1 print:text-[11px] print:mb-0.5 print:text-stone-600">
              <Ticket className="w-3.5 h-3.5 text-amber-400 print:text-amber-700" />
              Mesa Asignada en Plano
            </span>
            <p className="text-amber-300 font-bold text-sm print:text-xs print:text-stone-900">
              Mesa #{reservation.tableNumber} ({reservation.tableZone})
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-950/60 border border-stone-800/80 print:bg-white print:border-stone-300 print:p-2">
            <span className="text-stone-500 flex items-center gap-1.5 mb-1 print:text-[11px] print:mb-0.5 print:text-stone-600">
              <Users className="w-3.5 h-3.5 text-amber-400 print:text-amber-700" />
              Comensales
            </span>
            <p className="text-stone-200 font-semibold text-sm print:text-xs print:text-stone-900">
              {reservation.guests} personas (capacidad: {reservation.tableCapacity}p)
            </p>
          </div>
        </div>

        {/* PAYMENT / GUARANTEE VOUCHER SECTION */}
        <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-stone-950 via-emerald-950/20 to-stone-950 border border-emerald-500/40 space-y-3 text-xs print:bg-none print:bg-stone-50 print:border-emerald-700 print:p-2.5 print:space-y-1.5">
          <div className="flex items-center justify-between pb-2 border-b border-stone-800 print:pb-1 print:border-stone-300">
            <span className="font-bold text-emerald-400 flex items-center gap-1.5 text-xs uppercase tracking-wider print:text-[11px] print:text-emerald-800">
              <CreditCard className="w-4 h-4 print:w-3.5 print:h-3.5" />
              Comprobante de Garantía Pagado con Tarjeta
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-bold border border-emerald-500/30 print:text-[10px] print:text-emerald-800 print:border-emerald-600">
              ESTADO: APROBADO
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-[11px] print:grid-cols-3 print:gap-2 print:pt-0">
            <div>
              <span className="text-stone-500 block print:text-stone-600">Tarjeta / Método:</span>
              <span className="text-stone-200 font-mono font-semibold uppercase print:text-stone-900">
                {payment?.cardBrand || 'VISA'} •••• {payment?.cardLast4 || '4242'}
              </span>
            </div>
            <div>
              <span className="text-stone-500 block print:text-stone-600">N° de Transacción:</span>
              <span className="text-stone-200 font-mono font-semibold print:text-stone-900">
                {payment?.transactionId || 'TXN-AURA-782109'}
              </span>
            </div>
            <div>
              <span className="text-stone-500 block print:text-stone-600">Fecha y Hora de Pago:</span>
              <span className="text-stone-200 font-mono print:text-stone-900">
                {payment?.paidAt || reservation.createdAt}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between print:pt-1.5 print:border-stone-300">
            <div>
              <span className="text-stone-400 text-xs print:text-stone-800">Total Pagado en Garantía / Pre-orden:</span>
              <span className="block text-[10px] text-stone-500 print:text-stone-600">
                {payment
                  ? payment.depositAmount === 0 && payment.dishesAmount > 0
                    ? `(Garantía exonerada por pre-orden · Platos S/. ${payment.dishesAmount.toFixed(2)})`
                    : payment.dishesAmount > 0
                      ? `(Complemento garantía S/. ${payment.depositAmount.toFixed(2)} + Platos S/. ${payment.dishesAmount.toFixed(2)})`
                      : `(Garantía por comensal S/. ${payment.depositAmount.toFixed(2)})`
                  : `(Garantía por comensal S/. ${(reservation.guests * 30).toFixed(2)})`}
              </span>
            </div>
            <span className="text-base font-bold font-mono text-amber-400 print:text-sm print:text-stone-900">
              S/. {payment?.totalPaid ? payment.totalPaid.toFixed(2) : (reservation.guests * 30).toFixed(2)}
            </span>
          </div>

          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300/90 leading-tight print:p-1.5 print:text-[10px] print:text-emerald-900 print:border-emerald-400">
            ✓ <strong>100% Deducible en el Restaurante:</strong> Al solicitar su cuenta al maître o mozo en sala, los S/. {payment?.totalPaid ? payment.totalPaid.toFixed(2) : (reservation.guests * 30).toFixed(2)} pagados serán descontados del total de su consumo.
          </div>
        </div>

        {/* PRE-ORDERED DISHES SECTION (if any) */}
        {hasDishes && (
          <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3 text-xs print:bg-white print:border-stone-300 print:p-2.5 print:space-y-1">
            <div className="flex items-center justify-between pb-2 border-b border-stone-800 print:pb-1 print:border-stone-300">
              <span className="font-semibold text-stone-200 flex items-center gap-1.5 print:text-[11px] print:text-stone-900">
                <Utensils className="w-3.5 h-3.5 text-amber-400 print:text-amber-700" />
                Platos Pre-ordenados para Cocina:
              </span>
              <span className="text-stone-400 text-[11px] print:text-[10px] print:text-stone-600">
                {reservation.selectedDishes!.reduce((a, b) => a + b.quantity, 0)} platos en orden
              </span>
            </div>

            <div className="divide-y divide-stone-800/60 print:divide-stone-200">
              {reservation.selectedDishes!.map((dish) => (
                <div key={dish.dishId} className="py-2 flex items-center justify-between text-xs print:py-0.5 print:text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-amber-400/20 text-amber-400 font-bold flex items-center justify-center text-[11px] font-mono print:w-4 print:h-4 print:text-[10px] print:text-stone-900 print:border print:border-stone-400">
                      {dish.quantity}
                    </span>
                    <span className="text-stone-200 font-medium print:text-stone-900">{dish.name}</span>
                  </div>
                  <span className="font-mono text-stone-300 print:text-stone-900">
                    S/. {(dish.price * dish.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Contact info verification */}
        <div className="p-4 rounded-xl bg-stone-950/40 border border-stone-800 text-xs text-stone-400 space-y-1 print:bg-white print:border-stone-300 print:text-stone-800 print:p-2 print:text-[11px] print:space-y-0.5">
          <p>
            <span className="text-stone-500 print:text-stone-600">Correo de confirmación:</span> {reservation.email}
          </p>
          <p>
            <span className="text-stone-500 print:text-stone-600">Teléfono:</span> {reservation.phone}
          </p>
          {reservation.notes && (
            <p className="pt-2 border-t border-stone-800/80 print:pt-1 print:border-stone-200">
              <span className="text-stone-500 print:text-stone-600">Petición especial:</span> &ldquo;{reservation.notes}&rdquo;
            </p>
          )}
        </div>

        {/* Tolerance & Cancellation policy */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300/90 leading-relaxed space-y-1.5 print:bg-stone-50 print:border-stone-300 print:text-stone-700 print:p-2 print:text-[10px] print:leading-snug print:space-y-1">
          <p>
            <strong>Política de tolerancia:</strong> Mantenemos su mesa reservada hasta 15 minutos después de la hora indicada. Si experimenta demoras, comuníquese con nuestro maître al +51 (1) 619-8900.
          </p>
          <p className="text-amber-200/80 text-[11px] print:text-[10px] print:text-stone-600">
            <strong>Cancelación y reprogramación:</strong> Sin penalidad hasta <strong>24 horas antes</strong>. Pasado ese plazo o ante inasistencia, se retiene la garantía mínima de mesa (S/. {(reservation.guests * 30).toFixed(2)}) y, si realizó una pre-orden de platos mayor, el saldo restante se extorna a la misma tarjeta o queda como crédito a favor en sala.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-stone-800 flex flex-col sm:flex-row items-center gap-3 print:hidden">
          <button
            onClick={handlePrint}
            className="w-full sm:w-auto flex-1 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Imprimir Comprobante Fiscal</span>
          </button>

          <button
            onClick={onGoAdmin}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-amber-500/30 cursor-pointer"
          >
            <span>Ver en Panel Maître</span>
          </button>

          <button
            onClick={onNewReservation}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Nueva Reserva</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};