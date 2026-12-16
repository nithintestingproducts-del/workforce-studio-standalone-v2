import logoEmail from '../../../../assets/discover/logo-email.svg';
import logoEntra from '../../../../assets/discover/logo-entra.svg';
import logoFreshservice from '../../../../assets/discover/logo-freshservice.svg';
import logoIntune from '../../../../assets/discover/logo-intune.svg';
import logoM365 from '../../../../assets/discover/logo-m365.svg';
import logoPortal from '../../../../assets/discover/logo-portal.svg';
import logoSlack from '../../../../assets/discover/logo-slack.png';
import logoTeams from '../../../../assets/discover/logo-teams.png';
import logoWorkday from '../../../../assets/discover/logo-workday.svg';
import logoZoom from '../../../../assets/discover/logo-zoom.svg';

const SERVICE_LOGO: Record<string, string> = {
  fs: logoFreshservice,
  id: logoEntra,
  wd: logoWorkday,
  m365: logoM365,
  intune: logoIntune,
  zoom: logoZoom,
  teams: logoTeams,
  slack: logoSlack,
  portal: logoPortal,
  email: logoEmail,
};

export function hasServiceLogo(id: string) {
  return id in SERVICE_LOGO;
}
export function ServiceLogo({ id, size = 32 }: { id: string; size?: number }) {
  const src = SERVICE_LOGO[id];
  if (!src) return null;
  return <img className="wp-logo" src={src} alt="" width={size} height={size} />;
}

const GLYPH: Record<string, string> = {
  pw: 'M8 14V9.5a4 4 0 0 1 8 0V14M7 14h10v7H7z',
  mfa: 'M9 3h6v4H9zM8 7h8v14H8zM11 17h2',
  unlock: 'M8 11V8a4 4 0 0 1 7.5-2M7 11h10v8H7z',
  sw: 'M6 8h12v10H6zM9 8V6h6v2',
  lic: 'M7 7h10v4H7zM7 13h10v4H7z',
  vpn: 'M5 16c4-6 10-6 14 0M8 16c2.2-3.2 5.8-3.2 8 0M12 16.5h.01',
  wifi: 'M5 15c4-5 10-5 14 0M8 16.5c2-2.4 6-2.4 8 0M12 18h.01',
  zoom: 'M6 9h9v8H6zM15 12l4-2v8l-4-2z',
  leave: 'M7 5h10v14H7zM10 9h4M10 12h4',
  comp: 'M5 7h14v9H5zM9 19h6',
  badge: 'M8 4h8v6a4 4 0 0 1-8 0zM9 16h6v4H9z',
  access: 'M8 14V9.5a4 4 0 0 1 8 0V14M7 14h10v7H7z',
  software: 'M6 8h12v10H6zM9 8V6h6v2',
  network: 'M5 16c4-6 10-6 14 0M8 16c2.2-3.2 5.8-3.2 8 0',
  devices: 'M5 7h14v9H5zM9 19h6',
  hr: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 19c.6-2.6 2.8-4 6-4s5.4 1.4 6 4',
  joiners: 'M8 11a2.4 2.4 0 1 0 0-4.8A2.4 2.4 0 0 0 8 11zM16 11a2.4 2.4 0 1 0 0-4.8A2.4 2.4 0 0 0 16 11z',
  workplace: 'M5 19V9l7-4 7 4v10H5z',
  draft: 'M7 5h7l4 4v10H7z',
  refresh: 'M16 7a6 6 0 1 0 1.5 8.5M16 4v4h-4',
};

export function WorkflowGlyph({ id, category }: { id: string; category: string }) {
  const path = GLYPH[id] ?? GLYPH[category] ?? GLYPH.software;
  return (
    <span className={`wp-wglyph is-${category} is-${id}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  );
}
