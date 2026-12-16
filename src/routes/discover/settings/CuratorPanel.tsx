import { BATCH_FREQUENCIES, BOOTSTRAP_LOOKBACK_DAYS, LANGUAGES, type BatchFrequency } from '../../../lib/studio';
import { NotifySections } from './NotifySections';
import { LockedChip, Section, SelectRow, Stack, StepperRow } from './parts';
import type { TabProps } from './types';

/*
  Knowledge Curator's settings, on one page: how it starts when there is no knowledge base, how often it runs in a batch, how much
  evidence an insight needs, which language insights are written in, and who is told. It only ever suggests, so there is nothing to
  set about how far it goes on its own.
*/

export function CuratorPanel({ settings, patch }: TabProps) {
  if (settings.worker !== 'kc') return null;

  return (
    <div className="st-tabpanel">
      <Section title="Primary language" description="The language its insights are written in.">
        <SelectRow
          label="Language"
          value={settings.insights.language}
          options={LANGUAGES.map((language) => ({ value: language, label: language }))}
          onChange={(language) => patch({ insights: { language } })}
        />
      </Section>

      <Section title="Knowledge bootstrapping" description="No knowledge base yet? It starts by reading your recent tickets and suggests the first articles. You review every one.">
        <Stack>
          <SelectRow
            label="Look back"
            description="How far back it reads the first time it runs."
            value={String(settings.bootstrap.lookbackDays)}
            options={[...new Set([...BOOTSTRAP_LOOKBACK_DAYS, settings.bootstrap.lookbackDays])].sort((a, b) => a - b).map((days) => ({ value: String(days), label: `Last ${days} days` }))}
            onChange={(days) => patch({ bootstrap: { lookbackDays: Number(days) } })}
          />
          <div className="st-row">
            <div className="st-row-text"><b>What it does</b><span>Nothing goes live until you say so.</span></div>
            <LockedChip>Suggests only</LockedChip>
          </div>
        </Stack>
      </Section>

      <Section title="Batch run" description="How often it looks across your tickets for new and out-of-date content, in one go.">
        <SelectRow
          label="Run every"
          description="Between runs it only reacts to what you do. It never publishes."
          value={settings.batch.frequency}
          options={BATCH_FREQUENCIES.map((option) => ({ value: option.value, label: option.label }))}
          onChange={(frequency) => patch({ batch: { frequency: frequency as BatchFrequency } })}
        />
      </Section>

      <Section title="Evidence" description="How much has to back an insight before you see it.">
        <StepperRow
          label="Citation threshold"
          description="The fewest supporting tickets an insight needs before you see it."
          value={settings.insights.citationThreshold}
          min={1}
          max={100}
          unit="tickets"
          hint={(n) => (n === 1 ? 'Even one ticket is enough. Expect more insights, and more noise.' : `An insight needs at least ${n} tickets behind it.`)}
          onChange={(citationThreshold) => patch({ insights: { citationThreshold } })}
        />
      </Section>

      <NotifySections notify={settings.notify} patch={patch} />
    </div>
  );
}
