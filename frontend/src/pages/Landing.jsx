import { Link } from 'react-router-dom';
import { 
  History, 
  GitBranch, 
  GitMerge, 
  Sparkles, 
  Check, 
  ArrowRight, 
  Layout, 
  Code2, 
  Package
} from 'lucide-react';

const features = [
  {
    icon: <History size={24} />,
    title: 'Snapshot commits',
    desc: 'Every commit captures the complete state of your codebase. Browse any point in history instantly.',
  },
  {
    icon: <GitBranch size={24} />,
    title: 'Branch in seconds',
    desc: 'Create parallel workstreams from any commit. Branches are lightweight and near-instant.',
  },
  {
    icon: <GitMerge size={24} />,
    title: 'Merge with confidence',
    desc: 'Unified and side-by-side diff views show exactly what changed. Merge with a single click.',
  },
];

const pricing = [
  {
    name: 'Free',
    price: '$0',
    desc: 'Perfect for solo developers and open-source projects.',
    features: ['Unlimited public repos', '3 private repos', '5 collaborators', '1 GB storage', 'Community support'],
    cta: 'Get started',
    href: '/register',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$9',
    desc: 'For professional developers who need more power.',
    features: ['Unlimited repos', 'Unlimited collaborators', '50 GB storage', 'Advanced diff views', 'Priority support'],
    cta: 'Start free trial',
    href: '/register',
    highlight: true,
  },
  {
    name: 'Team',
    price: '$29',
    desc: 'Built for teams shipping together at scale.',
    features: ['Everything in Pro', 'SSO & audit logs', '500 GB storage', 'Admin controls', 'Dedicated support'],
    cta: 'Contact sales',
    href: '/register',
    highlight: false,
  },
];

const CODE_DEMO = `$ git init my-project
Initialized empty Zync repository

$ zn commit -m "feat: add authentication"
  ✔ Snapshotting 12 files...
  ✔ Computing SHA-256 hash...
  ✔ Commit 3a9f1c7 created

$ zn branch feature/dashboard
  ✔ Branch created from 3a9f1c7

$ zn pull-request create \\
    --from feature/dashboard \\
    --to main \\
    --title "Add dashboard page"
  ✔ PR #42 opened — 4 files changed`;

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)' }}>
      {/* ── Nav ───────────────────────────────── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(248,248,246,0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--color-border)',
        padding: '0 40px',
        height: 56,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/logo.png" alt="Zync" style={{ width: 28, height: 28, objectFit: 'contain', mixBlendMode: 'multiply' }} />
          <span className="logo-text" style={{ fontSize: 18 }}>Zync</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
        </div>
      </nav>

      {/* ── Hero ──────────────────────────────── */}
      <section style={{ padding: '100px 40px 80px', textAlign: 'center', maxWidth: 780, margin: '0 auto' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--color-accent-soft)', border: '1px solid var(--color-accent-border)', borderRadius: 100, padding: '4px 12px', fontSize: 12, color: 'var(--color-accent)', fontFamily: 'DM Mono', marginBottom: 28 }}>
          Now in public beta
        </div>

        <h1 className="font-serif" style={{ fontSize: 'clamp(42px, 6vw, 72px)', fontStyle: 'italic', lineHeight: 1.1, color: 'var(--color-ink)', marginBottom: 24 }}>
          Version control,<br />beautifully simple.
        </h1>

        <p style={{ fontSize: 18, color: 'var(--color-ink-2)', maxWidth: 540, margin: '0 auto 40px', lineHeight: 1.7 }}>
          Commits, branches, and pull requests — with a UI that actually feels good to use. Build better software, together.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg">Get started free</Link>
          <Link to="/login" className="btn btn-ghost btn-lg">
            View demo
            <ArrowRight size={18} />
          </Link>
        </div>

        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--color-ink-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          No credit card required
          <span style={{ color: 'var(--color-ink-4)' }}>·</span>
          Free forever plan
        </p>
      </section>

      {/* ── Code demo ─────────────────────────── */}
      <section style={{ padding: '0 40px 80px', maxWidth: 900, margin: '0 auto' }}>
        <div style={{
          background: '#0D1117',
          borderRadius: 14,
          border: '1px solid rgba(255,255,255,0.06)',
          overflow: 'hidden',
          boxShadow: '0 32px 64px rgba(0,0,0,0.12)',
        }}>
          {/* Window bar */}
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: 6 }}>
            {['#FF5F56','#FFBD2E','#27C93F'].map((c,i) => (
              <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.8 }} />
            ))}
            <span style={{ marginLeft: 8, fontSize: 11, color: '#6B7280', fontFamily: 'DM Mono' }}>terminal</span>
          </div>
          <pre style={{ padding: '24px 28px', color: '#E2E8F0', fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1.8, whiteSpace: 'pre-wrap', margin: 0 }}>
            {CODE_DEMO.split('\n').map((line, i) => {
              if (line.startsWith('$')) return <span key={i}><span style={{ color: '#7C3AED' }}>$</span><span style={{ color: '#C4B5FD' }}>{line.slice(1)}</span>{'\n'}</span>;
              if (line.trim().startsWith('✔')) return <span key={i} style={{ color: '#34D399' }}>{line}{'\n'}</span>;
              return <span key={i} style={{ color: '#9CA3AF' }}>{line}{'\n'}</span>;
            })}
          </pre>
        </div>
      </section>

      {/* ── Features ──────────────────────────── */}
      <section style={{ padding: '60px 40px 80px', maxWidth: 960, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: 28, fontWeight: 600, marginBottom: 12 }}>Everything you need to ship</h2>
        <p style={{ textAlign: 'center', color: 'var(--color-ink-3)', marginBottom: 48, fontSize: 15 }}>No plugins, no config files. Just code.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {features.map((f) => (
            <div key={f.title} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ width: 44, height: 44, background: 'var(--color-accent-soft)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent)' }}>{f.icon}</div>
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: 'var(--color-ink-3)', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing ───────────────────────────── */}
      <section style={{ padding: '60px 40px 100px', maxWidth: 960, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: 28, fontWeight: 600, marginBottom: 12 }}>Simple, honest pricing</h2>
        <p style={{ textAlign: 'center', color: 'var(--color-ink-3)', marginBottom: 48, fontSize: 15 }}>Start free. Scale when you're ready.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {pricing.map((plan) => (
            <div key={plan.name} className="card" style={{
              display: 'flex', flexDirection: 'column', gap: 0,
              border: plan.highlight ? '1.5px solid var(--color-accent)' : undefined,
              position: 'relative',
            }}>
              {plan.highlight && (
                <div style={{ position: 'absolute', top: -1, right: 16, background: 'var(--color-accent)', color: '#fff', fontSize: 10, fontFamily: 'DM Mono', fontWeight: 700, padding: '2px 8px', borderRadius: '0 0 6px 6px', letterSpacing: '0.05em' }}>POPULAR</div>
              )}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-ink-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{plan.name}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 8 }}>
                  <span style={{ fontSize: 36, fontWeight: 700, color: 'var(--color-ink)' }}>{plan.price}</span>
                  {plan.price !== '$0' && <span style={{ color: 'var(--color-ink-3)', fontSize: 14 }}>/mo</span>}
                </div>
                <p style={{ fontSize: 13, color: 'var(--color-ink-3)', lineHeight: 1.5 }}>{plan.desc}</p>
              </div>
              <hr className="divider" />
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, flex: 1, marginBottom: 20 }}>
                {plan.features.map((feat) => (
                  <li key={feat} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--color-ink-2)' }}>
                    <Check size={14} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                    {feat}
                  </li>
                ))}
              </ul>
              <Link to={plan.href} className={`btn w-full ${plan.highlight ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'center' }}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ────────────────────────────── */}
      <footer style={{ borderTop: '1px solid var(--color-border)', padding: '24px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img src="/logo.png" alt="Zync" style={{ width: 22, height: 22, objectFit: 'contain', mixBlendMode: 'multiply' }} />
          <span className="logo-text" style={{ fontSize: 14 }}>Zync</span>
        </div>
        <div style={{ display: 'flex', gap: 20 }}>
          {['Docs', 'Blog', 'GitHub', 'Status'].map(link => (
            <a key={link} href="#" style={{ fontSize: 12, color: 'var(--color-ink-3)', textDecoration: 'none' }}>{link}</a>
          ))}
        </div>
        <span style={{ fontSize: 12, color: 'var(--color-ink-4)' }}>© {new Date().getFullYear()} Zync. All rights reserved.</span>
      </footer>
    </div>
  );
}
