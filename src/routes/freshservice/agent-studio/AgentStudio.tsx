import { useState } from 'react';
import { Icon, Tag, TextButton, Table } from '@freshworks/dew-components';
import type { ColumnDef, IconName } from '@freshworks/dew-components';

/* ------------------------------------------------------------------ */
/* Secondary navigation (Build → Deploy → Analyze workflow)            */
/* ------------------------------------------------------------------ */

interface NavLeaf {
  id: string;
  label: string;
  icon: IconName;
}

const TOP_NAV: NavLeaf[] = [
  { id: 'overview', label: 'Overview', icon: 'Home' },
  { id: 'build', label: 'Build', icon: 'Build' },
  { id: 'test', label: 'Test', icon: 'CirclePlay' },
  { id: 'deploy', label: 'Deploy', icon: 'Cloud' },
];

const ANALYZE_CHILDREN: NavLeaf[] = [
  { id: 'performance', label: 'Performance', icon: 'Reports' },
  { id: 'improve', label: 'Improve', icon: 'MagicWand' },
  { id: 'logs', label: 'Conversation logs', icon: 'Conversation' },
];

function NavRow({
  item,
  active,
  indent,
  onSelect,
}: {
  item: NavLeaf;
  active: boolean;
  indent?: boolean;
  onSelect: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-150)',
        width: '100%',
        padding: '10px var(--spacing-200)',
        paddingLeft: indent ? 'var(--spacing-600)' : 'var(--spacing-200)',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        textAlign: 'left',
        fontSize: '14px',
        lineHeight: '20px',
        fontFamily: 'var(--base-font-family)',
        fontWeight: active ? 'var(--font-weight-semi-bold)' : 400,
        color: active ? 'var(--color-text-brand)' : 'var(--color-text-primary)',
        background: active
          ? 'var(--color-fill-semantic-info-mildest)'
          : hovered
            ? 'var(--color-fill-base)'
            : 'transparent',
      }}
    >
      <Icon
        name={item.icon}
        size="md"
        color={active ? 'var(--color-text-brand)' : 'var(--color-icon-secondary)'}
      />
      <span style={{ flex: 1 }}>{item.label}</span>
    </button>
  );
}

function SecondaryNav({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav
      aria-label="Agent Studio"
      style={{
        width: '240px',
        flexShrink: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid var(--color-boundary-border-mildest)',
        background: 'var(--color-fill-surface)',
      }}
    >
      {/* Agent identity */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-150)',
          padding: 'var(--spacing-300) var(--spacing-300) var(--spacing-200)',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'var(--color-fill-brand)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="Bots" size="lg" color="#ffffff" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-100)' }}>
          <span
            style={{
              fontSize: '15px',
              lineHeight: '18px',
              fontWeight: 'var(--font-weight-semi-bold)',
              color: 'var(--color-text-primary)',
            }}
          >
            Lighthouse 2.0
          </span>
          <Tag variant="green">Live</Tag>
        </div>
      </div>

      {/* Nav items */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          padding: '0 var(--spacing-150) var(--spacing-200)',
        }}
      >
        {TOP_NAV.map((item) => (
          <NavRow key={item.id} item={item} active={active === item.id} onSelect={onSelect} />
        ))}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-150)',
            padding: '10px var(--spacing-200)',
            fontSize: '14px',
            lineHeight: '20px',
            fontWeight: 'var(--font-weight-semi-bold)',
            color: 'var(--color-text-primary)',
          }}
        >
          <Icon name="Analyze" size="md" color="var(--color-icon-secondary)" />
          <span style={{ flex: 1 }}>Analyze</span>
          <Icon name="ChevronDown" size="sm" color="var(--color-icon-secondary)" />
        </div>
        {ANALYZE_CHILDREN.map((item) => (
          <NavRow
            key={item.id}
            item={item}
            active={active === item.id}
            indent
            onSelect={onSelect}
          />
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding: 'var(--spacing-200)', borderTop: '1px solid var(--color-boundary-border-mildest)' }}>
        <TextButton variant="secondary" prefixIcon="Present" size="default">
          Preview agent
        </TextButton>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable section + widget primitives                                */
/* ------------------------------------------------------------------ */

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-100)' }}>
      <h2
        style={{
          margin: 0,
          fontSize: '16px',
          lineHeight: '24px',
          fontWeight: 'var(--font-weight-semi-bold)',
          color: 'var(--color-text-primary)',
        }}
      >
        {title}
      </h2>
      <p style={{ margin: 0, fontSize: '13px', lineHeight: '20px', color: 'var(--color-text-secondary)' }}>
        {description}
      </p>
    </div>
  );
}

function Panel({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        border: '1px solid var(--color-boundary-border-mildest)',
        borderRadius: '12px',
        background: 'var(--color-fill-surface)',
        padding: 'var(--spacing-300)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Charts — clearly-labelled approximations (Dew has no chart library) */
/* ------------------------------------------------------------------ */

const JOURNEY = [
  { label: 'Resolved by Lighthouse 2.0', value: 12800, pct: 70, color: 'var(--color-fill-semantic-success)' },
  { label: 'Escalated to human agent', value: 5400, pct: 30, color: 'var(--color-fill-semantic-info)' },
  { label: 'Abandoned', value: 800, pct: 5, color: 'var(--color-fill-semantic-warning)' },
];

function JourneyChart() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-300)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--spacing-150)' }}>
        <span style={{ fontSize: '28px', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--color-text-primary)' }}>
          18,000
        </span>
        <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
          Total conversations (100%)
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-200)' }}>
        {JOURNEY.map((j) => (
          <div key={j.label} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: 'var(--color-text-primary)' }}>{j.label}</span>
              <span style={{ color: 'var(--color-text-secondary)' }}>
                {j.value.toLocaleString()} ({j.pct}%)
              </span>
            </div>
            <div style={{ height: '10px', borderRadius: '999px', background: 'var(--color-fill-base)' }}>
              <div
                style={{
                  width: `${j.pct}%`,
                  height: '100%',
                  borderRadius: '999px',
                  background: j.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: '13px', lineHeight: '20px', color: 'var(--color-text-secondary)' }}>
        4 out of 5 conversations were solved instantly by Freddy, freeing agents to focus on the
        toughest 5,400 cases.
      </p>
    </div>
  );
}

function PerformanceOverTime() {
  // Smooth-ish line approximation of the "conversations over time" trend.
  const points = [40, 36, 48, 30, 52, 70, 58, 84, 66, 92, 74, 60];
  const w = 920;
  const h = 180;
  const stepX = w / (points.length - 1);
  const coords = points.map((p, i) => [i * stepX, h - (p / 100) * h]);
  const linePath = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${w} ${h} L0 ${h} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="180" preserveAspectRatio="none" role="img" aria-label="Conversations over time trend">
        <defs>
          <linearGradient id="agentArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-fill-semantic-info)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-fill-semantic-info)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#agentArea)" />
        <path d={linePath} fill="none" stroke="var(--color-fill-semantic-info)" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--spacing-150)', fontSize: '11px', color: 'var(--color-text-placeholder)' }}>
        {['Aug 1', 'Aug 8', 'Aug 15', 'Aug 22', 'Aug 30'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </div>
  );
}

const TOPICS = [
  { label: 'Access & Account Issues', value: 3600, pct: 20 },
  { label: 'Network & VPN Issues', value: 1800, pct: 10 },
  { label: 'Software & Application Errors', value: 1790, pct: 10 },
  { label: 'Hardware & Device Support', value: 1790, pct: 10 },
  { label: 'Others', value: 1440, pct: 8 },
  { label: 'Service Requests', value: 1000, pct: 6 },
  { label: 'EMI Conversion Queries', value: 900, pct: 5 },
  { label: 'Card Upgrade Issues', value: 720, pct: 4 },
  { label: 'Rewards Redemption', value: 540, pct: 3 },
];

const TOPIC_FILLS = [
  'var(--color-fill-semantic-info-mildest)',
  'var(--color-fill-semantic-success-mildest)',
  'var(--color-fill-semantic-warning-mildest)',
  'var(--color-fill-semantic-error-mildest)',
];

function TopicDistribution() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-150)' }}>
      {TOPICS.map((t, i) => (
        <div
          key={t.label}
          style={{
            flexGrow: t.value,
            flexBasis: '160px',
            minHeight: '88px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 'var(--spacing-200)',
            borderRadius: '8px',
            background: TOPIC_FILLS[i % TOPIC_FILLS.length],
            border: '1px solid var(--color-boundary-border-mildest)',
          }}
        >
          <span style={{ fontSize: '13px', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--color-text-primary)' }}>
            {t.label}
          </span>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            {t.value.toLocaleString()} ({t.pct}%)
          </span>
        </div>
      ))}
    </div>
  );
}

const CHANNELS = [
  { label: 'AVS Team Bot', value: 6500, pct: 36, color: 'var(--color-fill-semantic-info)' },
  { label: 'Web Portal', value: 5200, pct: 29, color: 'var(--color-fill-semantic-success)' },
  { label: 'Slack', value: 2500, pct: 14, color: 'var(--color-fill-semantic-warning)' },
  { label: 'Email', value: 2000, pct: 11, color: 'var(--color-fill-brand)' },
  { label: 'Mobile App', value: 1500, pct: 8, color: 'var(--color-fill-semantic-error)' },
];

function ChannelDonut() {
  const r = 56;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-400)', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: '150px', height: '150px', flexShrink: 0 }}>
        <svg viewBox="0 0 150 150" width="150" height="150">
          <g transform="rotate(-90 75 75)">
            {CHANNELS.map((ch) => {
              const dash = (ch.pct / 100) * c;
              const seg = (
                <circle
                  key={ch.label}
                  cx="75"
                  cy="75"
                  r={r}
                  fill="none"
                  stroke={ch.color}
                  strokeWidth="20"
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += dash;
              return seg;
            })}
          </g>
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: '20px', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--color-text-primary)' }}>
            18,000
          </span>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>conversations</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-150)', flex: 1, minWidth: '180px' }}>
        {CHANNELS.map((ch) => (
          <div key={ch.label} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-150)', fontSize: '13px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: ch.color, flexShrink: 0 }} />
            <span style={{ flex: 1, color: 'var(--color-text-primary)' }}>{ch.label}</span>
            <span style={{ color: 'var(--color-text-secondary)' }}>
              {ch.value.toLocaleString()} ({ch.pct}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeedbackCard({
  tone,
  icon,
  label,
  value,
}: {
  tone: 'success' | 'error';
  icon: IconName;
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-200)',
        padding: 'var(--spacing-250)',
        borderRadius: '10px',
        background: `var(--color-fill-semantic-${tone}-mildest)`,
        border: `1px solid var(--color-boundary-semantic-${tone}-mild)`,
      }}
    >
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '999px',
          background: 'var(--color-fill-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon name={icon} size="md" color={`var(--color-icon-semantic-${tone})`} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: '22px', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--color-text-primary)' }}>
          {value}
        </span>
        <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>{label}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tables (real Dew Table)                                             */
/* ------------------------------------------------------------------ */

function Helpfulness({ value }: { value: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      <Icon name="Upvote" size="sm" color="var(--color-icon-semantic-warning)" />
      <span>{value}</span>
    </span>
  );
}

function ViewLink() {
  return (
    <TextButton variant="link" suffixIcon="ArrowRight" size="default">
      View
    </TextButton>
  );
}

const cellStrong = (text: string) => (
  <span style={{ fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--color-text-primary)' }}>{text}</span>
);

interface ServiceRow {
  id: number;
  item: string;
  category: string;
  requests: string;
  handoff: string;
  helpfulness: string;
}

const SERVICE_DATA: ServiceRow[] = [
  { id: 1, item: 'Apple MacBook', category: 'HR Management', requests: '3,240', handoff: '87%', helpfulness: '68%' },
  { id: 2, item: 'Password Reset', category: 'IT Support', requests: '2,980', handoff: '64%', helpfulness: '61%' },
  { id: 3, item: 'VPN Setup', category: 'Network', requests: '2,310', handoff: '43%', helpfulness: '66%' },
  { id: 4, item: 'Software Installation', category: 'Software', requests: '1,860', handoff: '98%', helpfulness: '72%' },
  { id: 5, item: 'Device Replacement', category: 'Hardware', requests: '1,180', handoff: '89%', helpfulness: '58%' },
];

const SERVICE_COLUMNS: ColumnDef<ServiceRow>[] = [
  { accessorKey: 'item', header: 'Service Item', cell: ({ row }) => cellStrong(row.original.item) },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'requests', header: 'Requests' },
  { accessorKey: 'handoff', header: 'Handoff %' },
  { accessorKey: 'helpfulness', header: 'Helpfulness %', cell: ({ row }) => <Helpfulness value={row.original.helpfulness} /> },
  { id: 'action', header: 'Action', cell: () => <ViewLink /> },
];

interface WorkflowRow {
  id: number;
  workflow: string;
  handled: string;
  handover: string;
  completion: string;
  helpfulness: string;
}

const WORKFLOW_DATA: WorkflowRow[] = [
  { id: 1, workflow: 'Password Reset', handled: '3,200', handover: '14%', completion: '87%', helpfulness: '68%' },
  { id: 2, workflow: 'VPN Setup', handled: '2,700', handover: '16%', completion: '64%', helpfulness: '61%' },
  { id: 3, workflow: 'Software Installation', handled: '2,500', handover: '20%', completion: '43%', helpfulness: '66%' },
  { id: 4, workflow: 'New Laptop Request', handled: '1,800', handover: '10%', completion: '98%', helpfulness: '72%' },
  { id: 5, workflow: 'Access Provisioning', handled: '1,300', handover: '18%', completion: '89%', helpfulness: '58%' },
];

const WORKFLOW_COLUMNS: ColumnDef<WorkflowRow>[] = [
  { accessorKey: 'workflow', header: 'Workflow', cell: ({ row }) => cellStrong(row.original.workflow) },
  { accessorKey: 'handled', header: 'Conversations Handled' },
  { accessorKey: 'handover', header: 'Handover %' },
  { accessorKey: 'completion', header: 'Completion rate %' },
  { accessorKey: 'helpfulness', header: 'Helpfulness %', cell: ({ row }) => <Helpfulness value={row.original.helpfulness} /> },
  { id: 'action', header: 'Action', cell: () => <ViewLink /> },
];

interface KnowledgeRow {
  id: number;
  title: string;
  source: string;
  sourceIcon: IconName;
  sent: string;
  helpful: string;
  notHelpful: string;
}

const KNOWLEDGE_DATA: KnowledgeRow[] = [
  { id: 1, title: 'How to Reset Your Password.pdf', source: 'file', sourceIcon: 'Files', sent: '3', helpful: '0', notHelpful: '0' },
  { id: 2, title: 'VPN Setup Guide (Windows)', source: 'FAQ', sourceIcon: 'ChatFAQ', sent: '3', helpful: '0', notHelpful: '0' },
  { id: 3, title: 'Software Installation Policy', source: 'FAQ', sourceIcon: 'ChatFAQ', sent: '3', helpful: '0', notHelpful: '0' },
  { id: 4, title: 'Device Replacement SOP', source: 'file', sourceIcon: 'Files', sent: '3', helpful: '0', notHelpful: '0' },
  { id: 5, title: 'MFA Enrollment Steps', source: 'FAQ', sourceIcon: 'ChatFAQ', sent: '3', helpful: '0', notHelpful: '0' },
];

const KNOWLEDGE_COLUMNS: ColumnDef<KnowledgeRow>[] = [
  { accessorKey: 'title', header: 'Title', cell: ({ row }) => cellStrong(row.original.title) },
  {
    accessorKey: 'source',
    header: 'Source',
    cell: ({ row }) => (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
        <Icon name={row.original.sourceIcon} size="sm" color="var(--color-icon-secondary)" />
        <span>{row.original.source}</span>
      </span>
    ),
  },
  { accessorKey: 'sent', header: 'Sent' },
  { accessorKey: 'helpful', header: 'Helpful' },
  { accessorKey: 'notHelpful', header: 'Not Helpful' },
];

function TableSection<T extends { id: string | number }>({
  title,
  description,
  columns,
  data,
  footerLabel,
}: {
  title: string;
  description: string;
  columns: ColumnDef<T>[];
  data: T[];
  footerLabel: string;
}) {
  return (
    <Panel style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-250)' }}>
      <SectionHeading title={title} description={description} />
      <Table data={data} columns={columns} skipPagination enableSorting={false} />
      <TextButton variant="link" suffixIcon="ArrowRight" size="default">
        {footerLabel}
      </TextButton>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AgentStudio() {
  const [activeNav, setActiveNav] = useState('performance');

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0, width: '100%' }}>
      <SecondaryNav active={activeNav} onSelect={setActiveNav} />

      <div style={{ flex: 1, minWidth: 0, overflowY: 'auto' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-400)',
            maxWidth: '1080px',
            margin: '0 auto',
            padding: 'var(--spacing-400) var(--spacing-500)',
          }}
        >
          {/* Page header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--spacing-300)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-100)' }}>
              <h1 style={{ margin: 0, fontSize: '22px', lineHeight: '30px', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--color-text-primary)' }}>
                Performance
              </h1>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                See how Lighthouse 2.0 is resolving conversations across every channel.
              </p>
            </div>
            <button
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--spacing-150)',
                padding: '8px var(--spacing-200)',
                borderRadius: '8px',
                border: '1px solid var(--color-boundary-border-mildest)',
                background: 'var(--color-fill-surface)',
                cursor: 'pointer',
                fontSize: '14px',
                fontFamily: 'var(--base-font-family)',
                color: 'var(--color-text-primary)',
                flexShrink: 0,
              }}
            >
              Last 30 Days
              <Icon name="ChevronDown" size="sm" color="var(--color-icon-secondary)" />
            </button>
          </div>

          {/* Journey */}
          <Panel style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-250)' }}>
            <SectionHeading
              title="The Journey of all Conversations"
              description="How conversations flow from intake to resolution across Lighthouse 2.0 and human agents."
            />
            <JourneyChart />
          </Panel>

          {/* Performance over time */}
          <Panel style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-250)' }}>
            <SectionHeading
              title="Performance over time"
              description="Total conversations handled by the AI agent over the selected period."
            />
            <PerformanceOverTime />
          </Panel>

          {/* Topic distribution */}
          <Panel style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-250)' }}>
            <SectionHeading
              title="Topic distribution"
              description="The most common topics customers reach out about."
            />
            <TopicDistribution />
          </Panel>

          {/* Channel + feedback */}
          <div style={{ display: 'flex', gap: 'var(--spacing-300)', flexWrap: 'wrap' }}>
            <Panel style={{ flex: '2 1 420px', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-250)' }}>
              <SectionHeading
                title="Channel distribution"
                description="Where conversations originate across your support surfaces."
              />
              <ChannelDonut />
            </Panel>
            <Panel style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-250)' }}>
              <SectionHeading
                title="Customer feedback"
                description="How customers rate their interactions with the AI agent."
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-200)' }}>
                <FeedbackCard tone="success" icon="Upvote" label="Positive feedback" value="4,320" />
                <FeedbackCard tone="error" icon="Downvote" label="Negative feedback" value="980" />
              </div>
            </Panel>
          </div>

          {/* Tables */}
          <TableSection
            title="Service Catalog Performance"
            description="View how service catalog items are used, how often they require handoff, and how users rate them."
            columns={SERVICE_COLUMNS}
            data={SERVICE_DATA}
            footerLabel="View all services"
          />
          <TableSection
            title="Workflow Performance"
            description="View which Workflows are active, how often they hand over, and what users say."
            columns={WORKFLOW_COLUMNS}
            data={WORKFLOW_DATA}
            footerLabel="View all Workflows"
          />
          <TableSection
            title="Knowledge usage"
            description="See which sources drive the most accurate and complete AI responses."
            columns={KNOWLEDGE_COLUMNS}
            data={KNOWLEDGE_DATA}
            footerLabel="View all sources"
          />
        </div>
      </div>
    </div>
  );
}
