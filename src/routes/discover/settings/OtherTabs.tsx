import { TextButton } from '@freshworks/dew-components';
import { ABOUT, SURVEYS, SURVEY_WHEN, workerById, type SurveyWhen } from '../../../lib/studio';
import { ChannelPreview, DEFAULT_ACCENT } from './ChannelPreview';
import { Section, SelectRow, Stack, TextField, ToggleRow, LockedList, WithPreview } from './parts';
import type { TabProps } from './types';

/** The Survey module's admin page, where a survey is created. A placeholder address until the page is live. */
const SURVEY_ADMIN_URL = 'https://digitskb.deploygenie.org/admin/surveys/new';

export function ConversationsTab({ settings, patch }: TabProps) {
  if (settings.worker !== 'wc') return null;
  const c = settings.conversations;
  const set = (change: Partial<typeof c>) => patch({ conversations: change });
  const p = settings.profile;
  const identity = { name: p.name || workerById('wc').name, logo: p.logo, accent: DEFAULT_ACCENT, description: p.description };
  const surveys = SURVEYS;
  const survey = surveys.find((item) => item.id === c.surveyId) ?? surveys[0]!;
  // Inactivity behaviour lives on the Handover tab, next to the human handover it can lead to.
  // "Picking a conversation back up" and "Notify the employee" are hidden, not deleted: their
  // settings and patch handlers are still in the draft underneath.
  return (
    <div className="st-tabpanel">
      <Section title="Feedback" description="A thumbs up or down when a conversation ends, so you see how it went from the employee’s side.">
        <Stack>
          <ToggleRow label="Ask for feedback when a conversation ends" checked={c.feedback} onChange={(feedback) => set({ feedback })} />
          {c.feedback ? (
            <WithPreview preview={<ChannelPreview identity={identity} messages={[{ from: 'worker', text: `Glad that’s sorted. ${c.feedbackQuestion}`.trim(), rating: 'thumbs' }]} />}>
              <TextField label="Question" description="Asked once, right after it resolves the request." value={c.feedbackQuestion} onChange={(feedbackQuestion) => set({ feedbackQuestion })} />
            </WithPreview>
          ) : null}
        </Stack>
      </Section>

      <Section title="Survey" description="A longer survey from your Survey module, sent on top of the quick feedback.">
        <Stack>
          <ToggleRow label="Send a survey when a conversation ends" checked={c.survey} onChange={(next) => set({ survey: next })} />
          {c.survey ? (
            <WithPreview preview={<ChannelPreview identity={identity} messages={[{ from: 'worker', text: survey.question, rating: survey.style }]} />}>
              <SelectRow
                label="Select a survey"
                description={survey.about}
                value={survey.id}
                options={surveys.map((item) => ({ value: item.id, label: item.name }))}
                onChange={(id) => set({ surveyId: id })}
              />
              <SelectRow
                label="When should I trigger it?"
                description={SURVEY_WHEN.find((item) => item.value === c.surveyWhen)?.about}
                value={c.surveyWhen}
                options={SURVEY_WHEN.map((item) => ({ value: item.value, label: item.label }))}
                onChange={(surveyWhen) => set({ surveyWhen: surveyWhen as SurveyWhen })}
              />
              <div className="st-row">
                <div className="st-row-text"><b>Need a different survey?</b><span>Create one on the Survey admin page. It shows in the list above once it exists. Each employee is asked once per conversation.</span></div>
                <TextButton variant="secondary" type="button" suffixIcon="ArrowSlantUp" onClick={() => window.open(SURVEY_ADMIN_URL, '_blank', 'noopener,noreferrer')}>Create a survey</TextButton>
              </div>
            </WithPreview>
          ) : null}
        </Stack>
      </Section>
    </div>
  );
}

export function AboutTab({ worker }: TabProps) {
  const { handles, wont } = ABOUT[worker];
  const name = workerById(worker).name;
  return (
    <div className="st-tabpanel">
      <Section title="What it handles" description={`The work ${name} takes on.`}>
        <ul className="st-chips is-static" aria-label="What it handles">
          {handles.map((item) => <li key={item} className="st-chip">{item}</li>)}
        </ul>
      </Section>
      <Section title="What it doesn’t do" description="Left to other workers or to people.">
        <LockedList label="What it doesn’t do" items={wont} />
      </Section>
    </div>
  );
}

