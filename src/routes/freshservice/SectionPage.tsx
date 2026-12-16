import { Navigate, useParams } from 'react-router-dom';
import ListAi from './imports/ListAi/ListAi';
import { DEFAULT_SECTION, getSection } from './sections';

export default function SectionPage() {
  const { section } = useParams<{ section: string }>();
  const active = getSection(section);

  if (!active) {
    return <Navigate to={`/freshservice/${DEFAULT_SECTION}`} replace />;
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-200)',
        textAlign: 'center',
        padding: 'var(--spacing-300)',
      }}
    >
      <div style={{ width: '160px', height: '160px' }}>
        <ListAi />
      </div>
      <h2
        style={{
          margin: 0,
          fontSize: '20px',
          lineHeight: '28px',
          fontWeight: 'var(--font-weight-semi-bold)',
          color: 'var(--color-text-primary)',
        }}
      >
        {active.label}
      </h2>
      <p
        style={{
          margin: 0,
          maxWidth: '480px',
          fontSize: '14px',
          lineHeight: '20px',
          color: 'var(--color-text-secondary)',
        }}
      >
        This is the <strong>{active.label}</strong> section. It is a blank Dew-powered
        canvas wired to the <code>/freshservice/{active.id}</code> route. Drop in components and
        prototype the {active.label.toLowerCase()} experience with the same chrome your team ships.
      </p>
    </div>
  );
}
