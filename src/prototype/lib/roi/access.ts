/** Who can open Value and who can edit assumptions. Config gate plus a mock role until a roles system exists. */
import { useSyncExternalStore } from 'react';

export type Role = 'admin' | 'finance_viewer' | 'member';

export const VALUE_ACCESS: { view: readonly Role[]; edit: readonly Role[] } = {
  view: ['admin', 'finance_viewer'],
  edit: ['admin'],
};

export const MOCK_USER: { name: string; role: Role } = { name: 'Tinoop T.', role: 'admin' };

let role: Role = MOCK_USER.role;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const getRole = () => role;

/** Switch the mock role (dev and tests). */
export function setMockRole(next: Role) {
  if (next === role) return;
  role = next;
  listeners.forEach((l) => l());
}

export const canViewValue = (r: Role) => VALUE_ACCESS.view.includes(r);
export const canEditAssumptions = (r: Role) => VALUE_ACCESS.edit.includes(r);

export function useRole(): Role {
  return useSyncExternalStore(subscribe, getRole, getRole);
}
export const useCanViewValue = () => canViewValue(useRole());
export const useCanEditAssumptions = () => canEditAssumptions(useRole());
