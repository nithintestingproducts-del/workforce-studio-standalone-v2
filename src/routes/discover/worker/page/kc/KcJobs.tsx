import { KcJobList } from './KcJobList';
import { KcOpsHead } from './KcOpsHead';
import { useKc } from './useKc';
import './kc.css';
import './kc-ops.css';

export function KcJobs() {
  const { kc } = useKc();
  return (
    <section className="kc">
      <KcOpsHead title="Jobs" lead="Each job only suggests. You decide." example={kc.example.label} />
      <KcJobList />
    </section>
  );
}
