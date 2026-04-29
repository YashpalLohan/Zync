import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';

// Pages (lazy-loaded)
const Landing       = React.lazy(() => import('./pages/Landing'));
const Login         = React.lazy(() => import('./pages/Login'));
const Register      = React.lazy(() => import('./pages/Register'));
const Dashboard     = React.lazy(() => import('./pages/Dashboard'));
const RepoPage      = React.lazy(() => import('./pages/RepoPage'));
const PullRequest   = React.lazy(() => import('./pages/PullRequest'));

function ProtectedRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function LoadingFallback() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F8F8F6' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <img src="/logo.png" alt="Zync" style={{ width: 40, height: 40, objectFit: 'contain', mixBlendMode: 'multiply' }} />
        <div style={{ fontSize: 13, color: '#6B6B8A', fontFamily: 'Geist, sans-serif' }}>Loading…</div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <React.Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Landing />} />
          <Route path="/login"    element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />

          {/* Protected */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/u/:username/:repo" element={<ProtectedRoute><RepoPage /></ProtectedRoute>} />
          <Route path="/u/:username/:repo/pull/:pr_id" element={<ProtectedRoute><PullRequest /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  );
}
