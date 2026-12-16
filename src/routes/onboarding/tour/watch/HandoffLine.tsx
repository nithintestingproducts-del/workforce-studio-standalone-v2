import type { Handoff } from './derive';

export default function HandoffLine({ handoff }: { handoff: Handoff }) {
  return (
    <div className={handoff.back ? 'sys back' : 'sys'}>
      {handoff.before}
      <b>{handoff.emphasis}</b>
    </div>
  );
}
