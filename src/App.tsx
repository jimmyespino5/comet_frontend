import { useState } from "react"
import { Dashboard } from "./pages/Dashboard"
import { useAuthStore } from './store/useAuthStore';
import { Login } from "./pages/Login"
import { Register } from "./pages/Register"
import { ChangePassword } from "./pages/ChangePassword"
import { ForgotPassword } from "./pages/ForgotPassword"
import { ResetPassword } from "./pages/ResetPassword"

function App() {
  // Nos suscribimos al estado isAuthenticated de Zustand
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const mustChangePassword = useAuthStore((state) => !!state.user?.must_change_password);
  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');

  // Enlace del correo: /reset-password?token=...&email=...
  const [resetLink, setResetLink] = useState<{ token: string; email: string } | null>(() => {
    if (window.location.pathname !== '/reset-password') return null;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    // Al copiar el enlace desde el HTML del correo, el "&" puede llegar escrito como "&amp;"
    const email = params.get('email') ?? params.get('amp;email');
    return token && email ? { token, email } : null;
  });

  const closeResetLink = () => {
    window.history.replaceState({}, '', '/'); // limpia el token de la barra de direcciones
    setResetLink(null);
    setView('login');
  };

  // Con una contraseña temporal, lo único disponible es cambiarla
  if (isAuthenticated && mustChangePassword) return <ChangePassword />;
  if (isAuthenticated) return <Dashboard />;

  if (resetLink) return <ResetPassword token={resetLink.token} email={resetLink.email} onDone={closeResetLink} />;
  if (view === 'register') return <Register onBackToLogin={() => setView('login')} />;
  if (view === 'forgot') return <ForgotPassword onBackToLogin={() => setView('login')} />;

  return <Login onShowRegister={() => setView('register')} onShowForgot={() => setView('forgot')} />;
}

export default App