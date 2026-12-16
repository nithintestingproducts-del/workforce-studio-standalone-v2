import { APPS, presetState, unblockedFor } from './mock';
import type { OverviewAction, OverviewState } from './types';

export type { OverviewAction, OverviewState };

/** Home opens Live by default: home.mode is 'live', so the slice starts as the `live` preset. Setup is reached only from the demo card. */
export const initialOverview: OverviewState = presetState('live');

export function overviewReducer(state: OverviewState, action: OverviewAction): OverviewState {
  switch (action.type) {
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
    case 'setPeriod':
      return { ...state, period: action.period };
    case 'applyPreset':
      return presetState(action.preset);
  }
}
