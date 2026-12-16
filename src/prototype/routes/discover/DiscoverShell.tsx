/**
 * Shim for the prototype pages copied from Digits_All (Overview, Monitor, Improve, Value/Economics).
 *
 * They run inside this app's Discover shell and read its `home` (pre/live mode) and assistant, so the
 * shell's Setup/Live switch drives them. The Overview store is the prototype's own (its shape differs
 * from this app's), held by `PrototypeProvider`. The prototype's dev stage control is not registered,
 * so this app's own Display state control keeps working.
 */
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { useDiscover as useAppDiscover } from '../../../routes/discover/DiscoverShell';
import { initialOverview, overviewReducer } from './home/overview/store';
import type { OverviewAction, OverviewState } from './home/overview/types';

type AppDiscover = ReturnType<typeof useAppDiscover>;

type PrototypeDiscover = Omit<AppDiscover, 'openAssistant' | 'overview' | 'dispatchOverview' | 'setWorkerStageControl'> & {
  openAssistant: (context?: string, question?: string, focusInsight?: string) => void;
  overview: OverviewState;
  dispatchOverview: Dispatch<OverviewAction>;
  setWorkerStageControl: (control: { currentId: string; currentLabel: string; stages: { id: string; label: string }[]; select: (id: string) => void } | null) => void;
};

type Store = { overview: OverviewState; dispatchOverview: Dispatch<OverviewAction> };
const StoreContext = createContext<Store | null>(null);

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [overview, dispatchOverview] = useReducer(overviewReducer, initialOverview);
  return <StoreContext.Provider value={{ overview, dispatchOverview }}>{children}</StoreContext.Provider>;
}

const noop = () => {};

export function useDiscover(): PrototypeDiscover {
  const app = useAppDiscover();
  const store = useContext(StoreContext);
  if (!store) throw new Error('Prototype pages must render inside PrototypeProvider');
  return {
    ...app,
    openAssistant: app.openAssistant as PrototypeDiscover['openAssistant'],
    overview: store.overview,
    dispatchOverview: store.dispatchOverview,
    setWorkerStageControl: noop,
  };
}
