import React, { useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { Home } from 'lucide-react';

export default function App() {
  const { isAuthenticated, isLoading, loadSession } = useAuthStore();

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        gap: '20px'
      }}>
        <div className="pulse-light-glow" style={{
          width: '64px',
          height: '64px',
          borderRadius: 'var(--radius-md)',
          background: 'linear-gradient(135deg, var(--color-primary) 0%, #6d28d9 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-glow)'
        }}>
          <Home size={32} color="#ffffff" className="animate-fan-slow" style={{ animationDuration: '4s' }} />
        </div>
        <p style={{
          fontSize: '14px',
          color: 'var(--text-secondary)',
          fontWeight: 500,
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          Synching Secure Nodes...
        </p>
      </div>
    );
  }

  return isAuthenticated ? <Dashboard /> : <Login />;
}
