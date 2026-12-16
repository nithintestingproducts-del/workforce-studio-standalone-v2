import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import freshserviceLogoPaths from './imports/Railnav-1/svg-ro96t70kgt';
import omniswitcherPaths from './imports/Railnav-2/svg-iz6iwg9g9p';
import topNavSvgPaths from './imports/TopNavigation-1-1/svg-aidbivqtu5';
import { NAV_SECTIONS, getSection, type NavSection } from './sections';
import {
  TopNavigation,
  TextButton,
  IconButton,
  Tag,
  Avatar,
  Badge,
  Breadcrumb,
  Icon,
} from '@freshworks/dew-components';

function RailItem({ item }: { item: NavSection }) {
  const [hovered, setHovered] = useState(false);
  return (
    <NavLink
      to={`/freshservice/${item.id}`}
      end
      aria-label={item.label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="flex shrink-0 items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-mild"
      style={({ isActive }) => ({
        width: '40px',
        height: '40px',
        borderRadius: '12px',
        background: isActive
          ? 'var(--color-fill-semantic-info-mildest)'
          : hovered
            ? 'var(--color-fill-base)'
            : 'transparent',
        borderColor: isActive ? 'var(--color-fill-semantic-info-mild)' : 'transparent',
        cursor: 'pointer',
      })}
    >
      {({ isActive }) => (
        <Icon
          name={isActive ? item.selectedIcon : item.icon}
          size="md"
          color={isActive ? undefined : 'var(--color-icon-secondary)'}
        />
      )}
    </NavLink>
  );
}

function RailNav() {
  return (
    <nav
      aria-label="Primary"
      style={{
        display: 'flex',
        height: '100%',
        width: '64px',
        flexShrink: 0,
        flexDirection: 'column',
        alignItems: 'center',
        background: 'var(--color-fill-container)',
      }}
    >
      <Link
        to="/"
        aria-label="Freshservice home"
        style={{
          display: 'flex',
          width: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 'var(--spacing-200)',
        }}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d={freshserviceLogoPaths.p3336b800} fill="#148FCC" />
          <path d={freshserviceLogoPaths.p8eb6d80} fill="white" />
        </svg>
      </Link>

      <div
        style={{
          display: 'flex',
          width: '100%',
          flex: 1,
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--spacing-100)',
          overflowY: 'auto',
          overflowX: 'clip',
          padding: 'var(--spacing-150)',
        }}
      >
        {NAV_SECTIONS.map((item) => (
          <RailItem key={item.id} item={item} />
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          width: '100%',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--spacing-100)',
          padding: 'var(--spacing-150)',
        }}
      >
        <div
          style={{
            height: '1px',
            width: '24px',
            background: 'var(--color-boundary-border-mildest)',
          }}
        />
        <button
          type="button"
          aria-label="Freshworks switcher"
          className="flex shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-mild"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 19.3519 19"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d={omniswitcherPaths.p1da8ee80} fill="#56D4AC" />
            <path d={omniswitcherPaths.p10b4c800} fill="#47D3E9" />
            <path d={omniswitcherPaths.p781b100} fill="#5DCB79" />
            <path d={omniswitcherPaths.p23490100} fill="#3785C1" />
            <path d={omniswitcherPaths.p31d89df0} fill="#41C670" />
            <path d={omniswitcherPaths.p17448000} fill="#F9B705" />
            <path d={omniswitcherPaths.p19619c40} fill="#AB6FB6" />
            <path d={omniswitcherPaths.p1840a600} fill="#E54B3B" />
            <path d={omniswitcherPaths.p3dbb6d80} fill="#EEAD0C" />
          </svg>
        </button>
      </div>
    </nav>
  );
}

function AppTopNav() {
  const { section } = useParams<{ section: string }>();
  const active = getSection(section);
  return (
    <TopNavigation aria-label="Application">
      <TopNavigation.Left>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-150)' }}>
          <button
            type="button"
            aria-label="Toggle navigation"
            style={{
              width: '16px',
              height: '16px',
              padding: 0,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <mask id="appshell-menu-mask" maskUnits="userSpaceOnUse" x="1" y="1" width="14" height="14" style={{ maskType: 'alpha' }}>
                <path d={topNavSvgPaths.p3349a880} fill="#276CF0" />
              </mask>
              <g mask="url(#appshell-menu-mask)">
                <rect x="1.06667" y="1.86719" width="13.6" height="2.04688" rx="1.02344" fill="var(--color-icon-primary)" />
                <rect x="1.06667" y="6.9751" width="13.6" height="2.04688" rx="1.02344" fill="var(--color-icon-primary)" />
                <rect x="1.06667" y="12.083" width="8.76444" height="2.04688" rx="1.02344" fill="var(--color-icon-primary)" />
              </g>
            </svg>
          </button>
          <Breadcrumb
            ariaLabel="Page breadcrumb"
            items={[
              { label: 'Freshservice', href: '#' },
              { label: active?.label ?? 'Freshservice' },
            ]}
          />
        </div>
      </TopNavigation.Left>
      <TopNavigation.Right
        search={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              height: '32px',
              flex: '1 1 auto',
              width: '380px',
              maxWidth: '100%',
              minWidth: '120px',
              padding: '0 8px',
              background: 'var(--color-fill-surface)',
              border: '1px solid var(--color-boundary-border-mildest)',
              borderRadius: '8px',
            }}
          >
            <div style={{ position: 'relative', width: '24px', height: '24px', flexShrink: 0 }}>
              <div style={{ position: 'absolute', inset: '20.83% 19.17% 19.17% 20.83%' }}>
                <svg width="100%" height="100%" viewBox="0 0 14.4 14.4" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path
                    clipRule="evenodd"
                    fillRule="evenodd"
                    d={topNavSvgPaths.p5c1a800}
                    fill="var(--color-icon-primary)"
                  />
                </svg>
              </div>
            </div>
            <input
              type="text"
              aria-label="Global search"
              placeholder="Search"
              style={{
                flex: 1,
                minWidth: 0,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '14px',
                lineHeight: '20px',
                color: 'var(--color-text-primary)',
                fontFamily: 'var(--base-font-family)',
              }}
            />
            <span
              aria-hidden
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 6px',
                borderRadius: '4px',
                background: 'var(--color-fill-container)',
                color: 'var(--color-text-secondary)',
                fontSize: '14px',
                lineHeight: '20px',
                flexShrink: 0,
              }}
            >
              /
            </span>
          </div>
        }
        buttons={
          <TextButton variant="secondary" prefixIcon="CirclePlus">
            Create
          </TextButton>
        }
        icons={
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-200)' }}>
            <button
              type="button"
              aria-label="Help"
              style={{
                width: '20px',
                height: '20px',
                padding: 0,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon name="Help" size="md" color="var(--color-icon-secondary)" />
            </button>
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <button
                type="button"
                aria-label="Notifications"
                style={{
                  width: '20px',
                  height: '20px',
                  padding: 0,
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon name="Notification" size="md" color="var(--color-icon-secondary)" />
              </button>
              <Badge style={{ position: 'absolute', top: '0', right: '0' }} />
            </div>
            <button
              type="button"
              aria-label="Marketplace"
              style={{
                width: '20px',
                height: '20px',
                padding: 0,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon name="Marketplace" size="md" color="var(--color-icon-secondary)" />
            </button>
          </div>
        }
        avatar={<Avatar name="Sam Taylor" size="sm" colorVariant="info" />}
      />
    </TopNavigation>
  );
}

function MainContent() {
  const { section } = useParams<{ section: string }>();
  const active = getSection(section);
  const isFullBleed = active?.id === 'agent-studio';

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderTopLeftRadius: '12px',
        borderTopRightRadius: '12px',
        marginRight: '5px',
        border: '1px solid var(--color-boundary-border-mildest)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 32px',
          borderBottom: '1px solid #C9D3DB',
          background: 'var(--color-fill-surface)',
          borderTopLeftRadius: '12px',
          borderTopRightRadius: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-150)' }}>
          <h1
            style={{
              margin: 0,
              fontSize: '16px',
              lineHeight: '24px',
              fontWeight: 'var(--font-weight-semi-bold)',
              color: 'var(--color-text-primary)',
            }}
          >
            {active?.label ?? 'Freshservice'}
          </h1>
          <Tag variant="gray">Prototype</Tag>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-150)' }}>
          <TextButton variant="primary" prefixIcon="CirclePlus" size="default">
            Create
          </TextButton>
          <IconButton iconName="MoreVertical" aria-label="More options" size="default" />
        </div>
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: isFullBleed ? 'hidden' : 'auto',
          display: 'flex',
          flexDirection: 'column',
          padding: isFullBleed ? 0 : 'var(--spacing-300)',
        }}
      >
        <Outlet />
      </div>
    </div>
  );
}

export default function Freshservice() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dew-dark-theme', 'dew-system-theme');
    root.classList.add('dew-light-theme');
  }, []);

  useEffect(() => {
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      const first = args[0];
      if (
        typeof first === 'string' &&
        first.includes('The `render` prop received a function named') &&
        first.includes('that starts with an uppercase letter')
      ) {
        return;
      }
      originalWarn(...args);
    };
    return () => {
      console.warn = originalWarn;
    };
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        height: '100vh',
        width: '100%',
        background: 'var(--color-fill-container)',
        fontFamily: 'var(--base-font-family)',
        color: 'var(--color-text-primary)',
        display: 'flex',
      }}
    >
      <RailNav />
      <div style={{ display: 'flex', minWidth: 0, flex: 1, flexDirection: 'column' }}>
        <AppTopNav />
        <div style={{ display: 'flex', minHeight: 0, flex: 1, background: 'transparent' }}>
          <MainContent />
        </div>
      </div>
    </div>
  );
}
