import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, InputField, TextButton } from '@freshworks/dew-components';
import { LANGUAGES, TONES, WORKER_SLUG, workerById, workerPath, type Tone } from '../../../lib/studio';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { ChannelPreview, DEFAULT_ACCENT, type Identity } from './ChannelPreview';
import { SidePicker } from '../rollout/launch/SidePicker';
import { ChipToggles, Section, SelectRow, Stack, TextAreaField, TextField, WithPreview } from './parts';
import type { TabProps } from './types';

/** How each tone answers the same request, so the choice is not abstract. */
const TONE_SAMPLE: Record<Tone, string> = {
  Friendly: 'Happy to help. I’ve checked your VPN profile and I’m resetting it now. Give me a minute.',
  Professional: 'I can help with that. I have reviewed your VPN profile and am resetting it now.',
  Concise: 'Resetting your VPN profile now. One minute.',
};

/** PNG, JPG and GIF work as an icon in Slack, Teams and the portal alike. */
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/gif'];
const LOGO_MAX_BYTES = 2 * 1024 * 1024;
/** The icon is shown big on purpose, so it is obvious this is where it is changed. */
const LOGO_TILE = 64;
/** Concierge only answers when someone writes to it (reactive, not proactive), so a greeting that opens a conversation is out of scope. Flip this to bring the section back; the draft still holds the text. */
const SHOW_GREETING = false;
/** The languages listed as chips at first; the rest are chosen in the side panel behind "Add more languages" (any already chosen stay listed). */
const LANGUAGES_SHOWN = 4;
const LANGUAGE_CODES: Record<string, string> = { English: 'EN', Español: 'ES', Français: 'FR', Deutsch: 'DE', Italiano: 'IT', Português: 'PT', Nederlands: 'NL', Svenska: 'SV', 日本語: 'JA', 中文: 'ZH' };
const LANGUAGE_NAMES: Record<string, string> = { Español: 'Spanish', Français: 'French', Deutsch: 'German', Italiano: 'Italian', Português: 'Portuguese', Nederlands: 'Dutch', Svenska: 'Swedish', 日本語: 'Japanese', 中文: 'Chinese' };
const SWATCHES = [DEFAULT_ACCENT, '#4A154B', '#0B6E4F', '#B4234F', '#1F2937'];
const HEX = /^#[0-9a-f]{6}$/i;

function LogoRow({ logo, onChange }: { logo: string | null; onChange: (next: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) { setError('Use a PNG, JPG or GIF.'); return; }
    if (file.size > LOGO_MAX_BYTES) { setError('Keep the file under 2 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') { setError(''); onChange(reader.result); } };
    reader.readAsDataURL(file);
  };
  return (
    <div className="st-logo-block">
      <input ref={input} type="file" accept={LOGO_TYPES.join(',')} className="st-sr" tabIndex={-1} aria-hidden="true"
        onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ''; }} />
      {/* The icon comes first and is the button: tapping it opens the file picker, so it is plain where to change it. */}
      <button type="button" className="st-logo-tile" aria-label={logo ? 'Replace icon' : 'Upload an icon'} onClick={() => input.current?.click()}>
        {logo ? <img src={logo} alt="" /> : <WorkerAvatar worker={WORKER_SLUG.wc} size={LOGO_TILE} motion="none" />}
      </button>
      <div className="st-logo-text">
        <b>Icon</b>
        <span>A square PNG, JPG or GIF, at least 512 by 512.</span>
        {error ? <span className="st-error" role="alert">{error}</span> : null}
      </div>
      <div className="st-logo-actions">
        <TextButton variant="secondary" type="button" onClick={() => input.current?.click()}>{logo ? 'Replace' : 'Upload'}</TextButton>
        {logo ? <TextButton variant="secondary" type="button" onClick={() => { setError(''); onChange(null); }}>Remove</TextButton> : null}
      </div>
    </div>
  );
}

/** A few ready colours, or any hex value. Only a full hex value reaches the draft. */
export function ColourRow({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const id = useId();
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) { setSeen(value); setText(value); }
  const type = (raw: string) => {
    const next = raw.startsWith('#') ? raw : `#${raw}`;
    setText(next);
    if (HEX.test(next)) onChange(next.toUpperCase());
  };
  return (
    <div className="st-row is-top">
      <div className="st-row-text">
        <label htmlFor={id}>Brand colour</label>
        <span>Behind its icon, and the portal’s chat header.</span>
      </div>
      <span className="st-colour">
        <span className="st-swatches" role="group" aria-label="Ready colours">
          {SWATCHES.map((swatch) => (
            <button key={swatch} type="button" className="st-swatch" style={{ background: swatch }} aria-label={swatch} aria-pressed={value.toUpperCase() === swatch} onClick={() => onChange(swatch)} />
          ))}
        </span>
        <span className="st-hex">
          <InputField id={id}>
            <InputField.Field>
              <InputField.Prefix><span className="st-hex-dot" style={{ background: HEX.test(value) ? value : DEFAULT_ACCENT }} /></InputField.Prefix>
              <InputField.Input type="text" value={text} maxLength={7} spellCheck={false} onChange={(next) => type(String(next ?? ''))} onBlur={() => setText(value)} />
            </InputField.Field>
          </InputField>
        </span>
      </span>
    </div>
  );
}

/** Slack and Teams take their name and icon from the service bot's own settings, so this page only points there. */
const PORTAL_CARD = (
  <section className="st-portal-card" aria-label="Where this identity applies">
    <p><b>This identity applies to the portal only.</b> For Slack and Teams, set the name and icon in each one’s own settings.</p>
    <ul>
      {(['Slack', 'Teams'] as const).map((channel) => (
        <li key={channel}>
          <Link to={workerPath('wc', 'channels')} viewTransition aria-label={`Open ${channel} settings`}>
            {channel}
            <Icon name="ArrowSlantUp" size="sm" color="currentColor" />
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

/** Concierge talks to employees in Slack, Teams and the portal, so its profile is a brand: who it is there, and how it talks. */
export function BrandingTab({ settings, patch }: TabProps) {
  const [pickingLanguages, setPickingLanguages] = useState(false);
  if (settings.worker !== 'wc') return null;
  const p = settings.profile;
  const set = (change: Partial<typeof p>) => patch({ profile: change });
  const identity: Identity = { name: p.name || workerById('wc').name, logo: p.logo, accent: DEFAULT_ACCENT, description: p.description };
  const preview = { identity };
  return (
    <div className="st-tabpanel">
      <Section title="Identity" description="Who employees see when they reach Concierge in the portal." aside={PORTAL_CARD}>
        <WithPreview preview={<ChannelPreview {...preview} profile messages={[]} />}>
          <LogoRow logo={p.logo} onChange={(logo) => set({ logo })} />
          <TextField label="Display name" description="Shown on every message it sends." value={p.name} onChange={(next) => set({ name: next })} />
          <TextField label="Short description" description="One line under the name on its profile." value={p.description} onChange={(description) => set({ description })} />
          {/* The brand colour is not offered for now: Concierge keeps the default, and the setting stays in the draft. */}
        </WithPreview>
      </Section>
      {SHOW_GREETING ? (
        <Section title="Greeting" description="The first thing it says when an employee opens a conversation.">
          <WithPreview preview={<ChannelPreview {...preview} messages={[{ from: 'worker', text: p.intro }]} />}>
            <TextAreaField label="Intro message" value={p.intro} rows={3} onChange={(intro) => set({ intro })} />
          </WithPreview>
        </Section>
      ) : null}
      <Section title="Tone" description="How it sounds. The preview shows the same answer in each tone.">
        <WithPreview preview={<ChannelPreview {...preview} messages={[{ from: 'employee', text: 'My VPN keeps dropping.' }, { from: 'worker', text: TONE_SAMPLE[p.tone] }]} />}>
          <SelectRow label="Tone of voice" value={p.tone} options={TONES.map((tone) => ({ value: tone, label: tone }))} onChange={(tone) => set({ tone })} />
        </WithPreview>
      </Section>
      <Section title="Languages" description="The languages it answers in. At least one stays on.">
        <ChipToggles legend="Languages" options={LANGUAGES.filter((language, i) => i < LANGUAGES_SHOWN || p.languages.includes(language))} selected={p.languages} onChange={(languages) => set({ languages })} />
        <div className="st-lang-more">
          <TextButton variant="secondary" size="mini" type="button" prefixIcon="CirclePlus" onClick={() => setPickingLanguages(true)}>Add more languages</TextButton>
          <small>{p.languages.length} of {LANGUAGES.length} supported languages on</small>
        </div>
        {pickingLanguages ? (
          <SidePicker
            title="Languages"
            reason={`${LANGUAGES.length} languages are supported. Pick every one it may answer in. At least one stays on.`}
            items={LANGUAGES.map((language) => ({ id: language, label: language, meta: LANGUAGE_NAMES[language], icon: <span className="st-lang-code">{LANGUAGE_CODES[language]}</span> }))}
            multi
            value={p.languages}
            selectLabel={() => 'Save'}
            countLabel={(count) => `${count} of ${LANGUAGES.length} on`}
            onSelect={(languages) => set({ languages })}
            onClose={() => setPickingLanguages(false)}
          />
        ) : null}
      </Section>
      <Section title="Business context" description="Anything it should know about your company. Terms, teams, things it should always mention.">
        <Stack>
          <TextAreaField label="Context" value={p.context} rows={6} placeholder="For example: We call laptops “devices”. Most staff use Okta." onChange={(context) => set({ context })} />
        </Stack>
      </Section>
    </div>
  );
}
