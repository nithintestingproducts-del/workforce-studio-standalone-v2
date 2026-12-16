import { STORIES, storyById, type Story } from './stories';

export type WatchView = 'thread' | 'map';

export type WatchState = {
  storyId: string;
  frame: number;
  playing: boolean;
  view: WatchView;
};

export type WatchAction =
  | { type: 'select-story'; storyId: string }
  | { type: 'set-view'; view: WatchView }
  | { type: 'toggle-play' }
  | { type: 'tick' }
  | { type: 'prev' }
  | { type: 'next' }
  | { type: 'jump'; frame: number };

export const initialWatchState: WatchState = {
  storyId: STORIES[0].id,
  frame: -1,
  playing: false,
  view: 'thread',
};

function storyLength(storyId: string) {
  return storyById(storyId).steps.length;
}

export function watchReducer(state: WatchState, action: WatchAction): WatchState {
  const length = storyLength(state.storyId);
  const done = state.frame >= length - 1;

  switch (action.type) {
    case 'select-story':
      return { ...state, storyId: action.storyId, frame: -1, playing: false };
    case 'set-view':
      return { ...state, view: action.view };
    case 'toggle-play':
      if (state.playing) return { ...state, playing: false };
      if (done) return { ...state, frame: 0, playing: true };
      return { ...state, frame: state.frame + 1, playing: true };
    case 'tick':
      if (!state.playing) return state;
      if (done) return { ...state, playing: false };
      return { ...state, frame: state.frame + 1 };
    case 'prev':
      if (state.playing || state.frame <= 0) return state;
      return { ...state, frame: state.frame - 1 };
    case 'next':
      if (state.playing || done) return state;
      return { ...state, frame: state.frame + 1 };
    case 'jump':
      return { ...state, frame: action.frame, playing: false };
    default:
      return state;
  }
}

export function currentStory(state: WatchState): Story {
  return storyById(state.storyId);
}
