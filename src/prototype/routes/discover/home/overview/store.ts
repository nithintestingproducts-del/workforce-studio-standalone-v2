import { APPS, presetState, unblockedFor } from './mock';
import type { OverviewAction, OverviewState } from './types';

export type { OverviewAction, OverviewState };

/** Home opens in live mode by default (home.mode), so the slice starts as the `live` preset. */
export const initialOverview: OverviewState = presetState('live');

export function overviewReducer(state: OverviewState, action: OverviewAction): OverviewState {
  switch (action.type) {
    case 'completeStep':
      return { ...state, steps: { ...state.steps, [action.id]: true } };
    case 'undoStep':
      return { ...state, steps: { ...state.steps, [action.id]: false } };
    case 'connectStart':
      return state.busyApp ? state : { ...state, busyApp: action.id };
    case 'connectDone': {
      const app = APPS.find((item) => item.id === action.id);
      const apps = { ...state.apps, [action.id]: true };
      return {
        ...state,
        apps,
        busyApp: state.busyApp === action.id ? null : state.busyApp,
        // Workflows that waited for this app now run.
        unblocked: { ...state.unblocked, ...unblockedFor(app ? [app.id] : []) },
      };
    }
    case 'actNudge':
      return { ...state, nudged: { ...state.nudged, [action.id]: true } };
    case 'undoNudge':
      return { ...state, nudged: { ...state.nudged, [action.id]: false } };
    case 'reconnect':
      return { ...state, issue: null };
    case 'start':
      // Steps and apps are kept: the admin did that work before launch.
      return { ...state, phase: 'firstWeek' };
    case 'setPeriod':
      return { ...state, period: action.period };
    case 'applyPreset':
      return presetState(action.preset);
  }
}
