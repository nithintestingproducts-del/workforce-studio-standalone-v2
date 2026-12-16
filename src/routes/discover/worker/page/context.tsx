import { createContext, useContext, type Dispatch, type ReactNode } from 'react';
import type { WorkerAction } from './reducer';
import type { WorkerSnapshot } from './state';
import type { Step, TabId, WorkerProfile } from './types';

export type WorkerPageContextValue = {
  profile: WorkerProfile;
  state: WorkerSnapshot;
  dispatch: Dispatch<WorkerAction>;
  goto: (step: Step) => void;
  show: (tab: TabId, section: string) => void;
  withUndo: (action: WorkerAction) => void;
};

const WorkerPageContext = createContext<WorkerPageContextValue | null>(null);

export function WorkerPageProvider({
  value,
  children,
}: {
  value: WorkerPageContextValue;
  children: ReactNode;
}) {
  return <WorkerPageContext.Provider value={value}>{children}</WorkerPageContext.Provider>;
}

export function useWorkerPage() {
  const value = useContext(WorkerPageContext);
  if (!value) throw new Error('useWorkerPage must be used inside WorkerStudio');
  return value;
}
