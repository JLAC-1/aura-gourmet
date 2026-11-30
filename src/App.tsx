import React, { useState, useCallback, lazy, Suspense } from 'react';
import { useReservations } from './hooks/useReservations';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReservationData, MenuItem } from './types';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

// Carga diferida de vistas (Code Splitting para mejorar tiempo de carga inicial)
const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })));
const Menu = lazy(() => import('./pages/Menu').then((m) => ({ default: m.Menu })));
const Reservations = lazy(() =>
  import('./pages/Reservations').then((m) => ({ default: m.Reservations }))
);
const Confirmation = lazy(() =>
  import('./pages/confirmation').then((m) => ({ default: m.Confirmation }))
);
const Admin = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Admin })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));

const PageLoader: React.FC = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-stone-400 text-xs">
    <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
    <span>Cargando sección...</span>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [confirmedReservation, setConfirmedReservation] = useState<ReservationData | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [preselectedDish, setPreselectedDish] = useState<MenuItem | null>(null);

  // Estado global y lógica de reservas desde Context API + useReducer
  const {
    reservations,
    tables,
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
  } = useReservations();

  // Manejadores memorizados con useCallback para evitar re-renders innecesarios
  const handleReservationComplete = useCallback((newRes: ReservationData) => {
    setConfirmedReservation(newRes);
    setActiveTab('confirmacion');
  }, []);

  const handleSelectDishForReservation = useCallback((dish: MenuItem) => {
    setPreselectedDish(dish);
    setActiveTab('reservas');
  }, []);

  const handleViewReservationFromAdmin = useCallback((res: ReservationData) => {
    setConfirmedReservation(res);
    setActiveTab('confirmacion');
  }, []);

  const handleGoHome = useCallback(() => setActiveTab('home'), []);
  const handleGoToReservations = useCallback(() => setActiveTab('reservas'), []);
  const handleGoToMenu = useCallback(() => setActiveTab('menu'), []);
  const handleGoToAdmin = useCallback(() => setActiveTab('admin'), []);
  const handleClearPreselectedDish = useCallback(() => setPreselectedDish(null), []);

  const handleNewReservation = useCallback(() => {
    setSelectedTableId(null);
    setActiveTab('reservas');
  }, [setSelectedTableId]);

  const handleAdminLogout = useCallback(() => {
    setIsAdminLoggedIn(false);
    setActiveTab('home');
  }, []);

  const isFullAdminView = activeTab === 'admin' && isAdminLoggedIn;

  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      
      {/* Barra superior (oculta en modo Admin completo) */}
      {!isFullAdminView && (
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      )}

      {/* Notificación flotante */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 duration-300">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl max-w-md text-xs font-medium backdrop-blur-md ${
              notification.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                : notification.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
                : 'bg-stone-900/95 border-amber-500/40 text-amber-200'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : notification.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{notification.message}</span>
          </div>
        </div>
      )}

      {/* Contenido principal con ErrorBoundary y Suspense */}
      <main className={`flex-1 ${isFullAdminView ? 'w-full' : 'max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8'}`}>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            {activeTab === 'home' && (
              <Home
                onGoToReservations={handleGoToReservations}
                onGoToMenu={handleGoToMenu}
                onGoToAdmin={handleGoToAdmin}
                tables={tables}
              />
            )}

            {activeTab === 'menu' && (
              <Menu
                menuItems={menuItems}
                onSelectDishForReservation={handleSelectDishForReservation}
                onGoToReservations={handleGoToReservations}
              />
            )}

            {activeTab === 'reservas' && (
              <Reservations
                tables={tables}
                menuItems={menuItems}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
                selectedShift={selectedShift}
                setSelectedShift={setSelectedShift}
                selectedTime={selectedTime}
                setSelectedTime={setSelectedTime}
                selectedGuests={selectedGuests}
                setSelectedGuests={setSelectedGuests}
                selectedZone={selectedZone}
                setSelectedZone={setSelectedZone}
                selectedTableId={selectedTableId}
                setSelectedTableId={setSelectedTableId}
                selectedTable={selectedTable}
                initialSelectedDish={preselectedDish}
                onClearInitialSelectedDish={handleClearPreselectedDish}
                onCreateReservation={createReservation}
                onReservationComplete={handleReservationComplete}
              />
            )}

            {activeTab === 'confirmacion' && (
              <Confirmation
                reservation={confirmedReservation}
                onNewReservation={handleNewReservation}
                onGoHome={handleGoHome}
                onGoAdmin={handleGoToAdmin}
              />
            )}

            {/* Acceso y Panel Maître */}
            {activeTab === 'admin' && !isAdminLoggedIn && (
              <Login
                onLoginSuccess={() => setIsAdminLoggedIn(true)}
                onBackToHome={handleGoHome}
              />
            )}

            {activeTab === 'admin' && isAdminLoggedIn && (
              <Admin
                reservations={reservations}
                tables={tables}
                menuItems={menuItems}
                stats={stats}
                onUpdateStatus={updateReservationStatus}
                onCancelReservation={cancelReservation}
                onReassignTable={reassignReservationTable}
                onCreateReservation={createReservation}
                onAddDish={addDish}
                onUpdateDish={updateDish}
                onToggleDishStatus={toggleDishStatus}
                onDeleteDish={deleteDish}
                onResetData={resetToInitialData}
                onSelectReservationForView={handleViewReservationFromAdmin}
                onLogout={handleAdminLogout}
                onBackToClientSite={handleGoHome}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Pie de página (oculto en modo Admin completo) */}
      {!isFullAdminView && (
        <Footer
          setActiveTab={setActiveTab}
        />
      )}

    </div>
  );
}