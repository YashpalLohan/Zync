import { Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

export default function TopNav({ breadcrumbs = [], actions }) {
  const user = useAuthStore((s) => s.user);
  const initial = user?.name?.[0]?.toUpperCase() ?? '?';

  return (
    <header className="topnav">
      {/* Breadcrumbs */}
      <div className="breadcrumb" style={{ flex: 1 }}>
        {breadcrumbs.map((crumb, i) => (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && <span className="breadcrumb-sep">/</span>}
            {crumb.to ? (
              <Link to={crumb.to}>{crumb.label}</Link>
            ) : (
              <span style={{ color: 'var(--color-ink)', fontWeight: 500 }}>{crumb.label}</span>
            )}
          </span>
        ))}
      </div>

      {/* Actions slot */}
      {actions && <div className="flex items-center gap-2">{actions}</div>}

      {/* Avatar */}
      <div className="avatar avatar-sm" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
        {initial}
      </div>
    </header>
  );
}
