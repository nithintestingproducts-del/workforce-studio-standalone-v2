import { createContext, useContext } from 'react';
import type { WidgetBlock } from '../dashboard/store';

/** Lets an answer's chart, tiles or table offer "Add to My dashboard", and tells a widget to leave its own title to the card. */
export type BlockTools = { add?: (block: WidgetBlock) => void; has?: (block: WidgetBlock) => boolean; inWidget?: boolean; /** True inside the Freshworker panel, which skips the notes that follow an answer. */ copilot?: boolean };

export const BlockToolsContext = createContext<BlockTools>({});
export const useBlockTools = () => useContext(BlockToolsContext);
