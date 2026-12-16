import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/ui/PageHeader';
import { FRESHNESS, sourceScope, unitOf, useStudio, workerPath, workers } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import './knowledge.css';

/** Knowledge across the Studio: every source any worker reads, and who reads it. Each worker chooses its own folders on its own Knowledge page. */
export function StudioKnowledgePage() {
  const state = useStudio();
  const apps = [...new Set(workers.flatMap((worker) => state.sources[worker.id].map((source) => source.app)))];
  return (
    <div className="ui-page">
      <PageHeader title="Knowledge" lede="Every source your workers read. Each worker chooses its own folders on its Knowledge page." eyebrow="Workforce Studio · Shared" />
      <div className="kn-page">
        <div className="kn-list">
          {apps.map((app) => {
            const readers = workers.flatMap((worker) => state.sources[worker.id].filter((source) => source.app === app).map((source) => ({ worker, source })));
            const first = readers[0]!.source;
            return (
              <div key={app} className="kn-row is-static">
                <AppMark app={app === 'Freshservice' ? 'Freshservice knowledge base' : app} />
                <span className="kn-row-text">
                  <b>{first.name}</b>
                  <small>{FRESHNESS(first)} · read by {readers.length} worker{readers.length === 1 ? '' : 's'}</small>
                  <span className="kn-readers">
                    {readers.map(({ worker, source }) => {
                      const scope = sourceScope(source);
                      return <Link key={worker.id} to={workerPath(worker.id, 'knowledge')}>{worker.name}<em>{scope.folders ? `${scope.items.toLocaleString('en-US')} ${unitOf(source, scope.items)}` : 'nothing chosen'}</em></Link>;
                    })}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
