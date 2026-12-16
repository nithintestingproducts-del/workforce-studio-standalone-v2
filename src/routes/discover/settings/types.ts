import type { SettingsPatch, WorkerId, WorkerSettings } from '../../../lib/studio';

/** Change the draft. A patch names only the fields it changes; lists are replaced whole. */
export type Patch = (patch: SettingsPatch) => void;

export type TabProps = { worker: WorkerId; settings: WorkerSettings; patch: Patch };
