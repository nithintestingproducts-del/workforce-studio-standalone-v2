import { createContext, useContext } from 'react';
import type { WorkerId } from '../lib/studio';

/** The right-hand column, as in Studio: Studio's chat pane (talk to a Digit) or its Meet pane (a Digit's details). */
export type Dock = { kind: 'try' | 'meet'; worker: WorkerId } | null;
export const ChatDock = createContext<{ open: (worker: WorkerId) => void; meet: (worker: WorkerId) => void; close: () => void; isOpen: boolean }>({ open: () => {}, meet: () => {}, close: () => {}, isOpen: false });
export const useChatDock = () => useContext(ChatDock);
