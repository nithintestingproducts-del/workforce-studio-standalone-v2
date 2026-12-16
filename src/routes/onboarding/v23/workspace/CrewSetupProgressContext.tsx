import { createContext, useContext, type ReactNode } from 'react';
import { useCrewAtWorkSequence, type CrewSequencePace } from './useCrewAtWorkSequence';

type CrewSetupProgressContextValue = ReturnType<typeof useCrewAtWorkSequence>;

const CrewSetupProgressContext = createContext<CrewSetupProgressContextValue | null>(null);

export function CrewSetupProgressProvider({
  children,
  pace = 'default',
}: {
  children: ReactNode;
  pace?: CrewSequencePace;
}) {
  const value = useCrewAtWorkSequence(pace);
  return (
    <CrewSetupProgressContext.Provider value={value}>{children}</CrewSetupProgressContext.Provider>
  );
}

export function useCrewSetupProgress() {
  const ctx = useContext(CrewSetupProgressContext);
  if (!ctx) {
    throw new Error('useCrewSetupProgress must be used within CrewSetupProgressProvider');
  }
  return ctx;
}

export function useCrewSetupProgressOptional() {
  return useContext(CrewSetupProgressContext);
}
