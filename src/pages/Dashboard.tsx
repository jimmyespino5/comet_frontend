import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { Modal } from '../components/ui';
import { ChangePasswordForm } from '../components/auth/ChangePasswordForm';
import { useIsTableStaff } from '../hooks/useIsTableStaff';
import { TeamsManagement } from './TeamsManagement';
import { TournamentsManagement } from './TournamentsManagement';
import { TeamTournamentManager } from './TeamTournamentManager';
import { CalendarManagement } from './CalendarManagement';
import { StandingsManagement } from './StandingsManagement';
import { SheetsManagement } from './SheetsManagement';
import { FinanceManagement } from './FinanceManagement';
import { UsersManagement } from './UsersManagement';
import { OverviewDashboard } from './OverviewDashboard';
import { api } from '../services/api';
import { useTournamentStore } from '../store/useTournamentStore';

type Tab = 'overview' | 'teams' | 'matches' | 'standings' | 'finances' | 'tournaments' | 'registration' | 'sheets' | 'users';

// Fuente única de la navegación: la usan el sidebar de escritorio, el menú móvil y el título del topbar
const NAV_ITEMS: { id: Tab; label: string; title: string; icon: string }[] = [
  { id: 'overview', label: 'Resumen General', title: 'Panel de Control', icon: '📊' },
  { id: 'tournaments', label: 'Gestión de Torneos', title: 'Gestión de Torneos', icon: '🏆' },
  { id: 'registration', label: 'Inscripción y Plantilla', title: 'Inscripción y Plantilla', icon: '📝' },
  { id: 'teams', label: 'Equipos y Jugadores', title: 'Equipos y Plantillas', icon: '🛡️' },
  { id: 'matches', label: 'Jornadas y Calendario', title: 'Jornadas y Partidos', icon: '📅' },
  { id: 'sheets', label: 'Planillas de Juego', title: 'Planillas de Juego', icon: '📋' },
  { id: 'standings', label: 'Tablas y Goleadores', title: 'Posiciones y Goleadores', icon: '🏆' },
  { id: 'finances', label: 'Deudas, Multas y Pagos', title: 'Control Financiero', icon: '💳' },
  { id: 'users', label: 'Usuarios', title: 'Usuarios', icon: '👥' },
];

export const Dashboard: React.FC = () => {
  const { user, logout } = useAuthStore();
  const isTableStaff = useIsTableStaff();
  // La mesa técnica entra directo a las planillas; el resto, al resumen
  const [activeTab, setActiveTab] = useState<Tab>(isTableStaff ? 'sheets' : 'overview');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { activeTournament, setActiveTournament } = useTournamentStore();
  
  useEffect(() => {
    const fetchActiveTournament = async () => {
      try {
        const response = await api.get('/api/tournaments');
        const tournaments = Array.isArray(response.data) ? response.data : response.data.data || [];
        
        // Buscamos el que esté en progreso (in_progress)
        const current = tournaments.find((t: any) => t.status === 'in_progress');
        setActiveTournament(current || null);
      } catch (err) {
        console.error('Error al sincronizar el torneo activo', err);
      }
    };

    fetchActiveTournament();
  }, [setActiveTournament]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMenuOpen]);

  //const activeTournament = tournaments.find(t => t.status === 'in_progress');
  //const { user } = useAuthStore();
  const isAdmin = useIsAdmin();
  
  // Para el delegado, "Gestión de Torneos" es "Mi Torneo": solo ve donde está inscrito
  const labelOf = (item: (typeof NAV_ITEMS)[number]) => (!isAdmin && item.id === 'tournaments' ? 'Mi Torneo' : item.label);
  const titleOf = (item: (typeof NAV_ITEMS)[number]) => (!isAdmin && item.id === 'tournaments' ? 'Mi Torneo' : item.title);
  const currentItem = NAV_ITEMS.find((item) => item.id === activeTab);

  // Admin: todo. Mesa técnica: solo las planillas. Delegado: todo menos las planillas y los usuarios.
  const visibleNav = NAV_ITEMS.filter((item) => {
    if (isTableStaff) return item.id === 'sheets';
    if (item.id === 'sheets' || item.id === 'users') return isAdmin;
    return true;
  });

  const goTo = (tab: Tab) => {
    setActiveTab(tab);
    setIsMenuOpen(false);
  };

  // Contenido del sidebar: se reutiliza en escritorio y en el drawer móvil
  const renderSidebar = () => (
    <>
      <div>
        {/* Logo / Título */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            ⚽
          </div>
          <span className="font-bold text-white tracking-wide">Futsal Manager</span>
        </div>
        <div className="px-6 pt-4">
          <span className="text-xs text-slate-400">
            {isAdmin
              ? '🛡️ Vista de Administrador (Todos los equipos)'
              : isTableStaff
                ? '📋 Mesa técnica'
                : '👤 Vista de Delegado (Tus equipos)'}
          </span>
        </div>

        {/* Menú de Opciones */}
        <nav className="p-4 space-y-1.5" aria-label="Navegación principal">
          {visibleNav.map((item) => (
            <button
              key={item.id}
              onClick={() => goTo(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                activeTab === item.id
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              {labelOf(item)}
            </button>
          ))}
        </nav>
      </div>

      {/* Zona inferior del sidebar */}
      <div className="p-4 border-t border-slate-800 space-y-1">
        <button
          onClick={() => {
            setPasswordOpen(true);
            setIsMenuOpen(false);
          }}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <span aria-hidden="true">🔑</span> Cambiar contraseña
        </button>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <span aria-hidden="true">🚪</span> Cerrar Sesión
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">

      {/* Sidebar de escritorio */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden md:flex flex-col justify-between">
        {renderSidebar()}
      </aside>

      {/* Menú móvil (drawer) */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menú de navegación">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 max-w-[85vw] bg-slate-900 border-r border-slate-800 flex flex-col justify-between overflow-y-auto">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Contenido Principal */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Topbar */}
        <header className="h-16 bg-slate-900/50 backdrop-blur border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              onClick={() => setIsMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={isMenuOpen}
              className="md:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 5h14M3 10h14M3 15h14" />
              </svg>
            </button>

            <h1 className="text-lg font-bold text-white hidden md:block">
              {currentItem ? titleOf(currentItem) : ''}
            </h1>

            {/* Torneo activo (no aplica a la mesa técnica) */}
            {!isTableStaff && (
              <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800 px-3 sm:px-4 py-2 rounded-xl min-w-0">
                <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none"></span>
                <div className="text-xs min-w-0">
                  <span className="text-slate-400 font-medium hidden sm:inline">Torneo Activo: </span>
                  <span className="text-white font-bold truncate inline-block max-w-[9rem] sm:max-w-none align-bottom">
                    {activeTournament ? `${activeTournament.name} (${activeTournament.edition})` : 'Ninguno seleccionado'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-white">{user?.name || 'Administrador'}</p>
              <p className="text-xs text-slate-400">{user?.email || 'admin@futsal.com'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-600 font-bold text-white flex items-center justify-center border-2 border-emerald-400/30">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
          </div>
        </header>

        {/* Área Dinámica de Contenido */}
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto flex flex-col">
          
          {/* Vista: Resumen General (datos reales del torneo en proceso) */}
          {activeTab === 'overview' && <OverviewDashboard onNavigate={setActiveTab} />}

          {activeTab === 'tournaments' && <TournamentsManagement />}
          {activeTab === 'teams' && <TeamsManagement />}
          {activeTab === 'registration' && <TeamTournamentManager />}
          {activeTab === 'matches' && <CalendarManagement />}
          {activeTab === 'standings' && <StandingsManagement />}
          {activeTab === 'sheets' && <SheetsManagement />}

          {activeTab === 'finances' && <FinanceManagement />}
          {activeTab === 'users' && <UsersManagement />}

        </main>
      </div>


      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Cambiar contraseña"
        description="Al cambiarla, se cierran tus sesiones abiertas en otros dispositivos."
      >
        {passwordOpen && <ChangePasswordForm onDone={() => setPasswordOpen(false)} onCancel={() => setPasswordOpen(false)} />}
      </Modal>
    </div>
  );
};