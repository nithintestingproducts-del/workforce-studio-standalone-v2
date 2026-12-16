import type { IconName } from '@freshworks/dew-components';

export interface NavSection {
  /** Route segment under /freshservice and rail item id. */
  id: string;
  label: string;
  icon: IconName;
  selectedIcon: IconName;
}

/**
 * Primary rail navigation items. Each one is wired to a `/freshservice/:section`
 * route so the starter can be used to prototype individual sections.
 */
export const NAV_SECTIONS: NavSection[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'LeftNavBar/Dashboard', selectedIcon: 'LeftNavBar/DashboardSelected' },
  { id: 'tickets', label: 'Tickets', icon: 'LeftNavBar/Tickets', selectedIcon: 'LeftNavBar/TicketsSelected' },
  { id: 'changes', label: 'Changes', icon: 'LeftNavBar/Changes', selectedIcon: 'LeftNavBar/ChangesSelected' },
  { id: 'problems', label: 'Problems', icon: 'LeftNavBar/Problems', selectedIcon: 'LeftNavBar/ProblemsSelected' },
  { id: 'services', label: 'Service catalog', icon: 'LeftNavBar/Services', selectedIcon: 'LeftNavBar/ServicesSelected' },
  { id: 'assets', label: 'Assets', icon: 'LeftNavBar/Assets', selectedIcon: 'LeftNavBar/AssetsSelected' },
  { id: 'inventory', label: 'Inventory', icon: 'LeftNavBar/Inventory', selectedIcon: 'LeftNavBar/InventorySelected' },
  { id: 'analytics', label: 'Analytics', icon: 'LeftNavBar/Analytics', selectedIcon: 'LeftNavBar/AnalyticsSelected' },
  { id: 'agent-studio', label: 'Agent Studio', icon: 'LeftNavBar/Chatbot', selectedIcon: 'LeftNavBar/ChatbotSelected' },
  { id: 'settings', label: 'Settings', icon: 'LeftNavBar/Settings', selectedIcon: 'LeftNavBar/SettingsSelected' },
];

/** Section the bare /freshservice route redirects to. */
export const DEFAULT_SECTION = 'dashboard';

export function getSection(id: string | undefined): NavSection | undefined {
  return NAV_SECTIONS.find((section) => section.id === id);
}
