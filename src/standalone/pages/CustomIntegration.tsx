import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextButton, TextField } from '@freshworks/dew-components';
import { Segmented } from '../../components/ui/Segmented';
import { PageHeader } from '../../components/ui';
import { user } from '../data';
import { allIntegrations, integrationStore, useIntegrations, type ToolMode } from '../integrations/store';
import '../integrations/integrations.css';

type Step = 1 | 2 | 3 | 4 | 5;
type Auth = 'oauth' | 'key' | 'none';

const FOUND = [
  { name: 'Search runbooks', write: false }, { name: 'Read runbook', write: false }, { name: 'List on-call', write: false }, { name: 'Read service status', write: false },
  { name: 'Read deploy history', write: false }, { name: 'List alerts', write: false }, { name: 'Read incident', write: false },
  { name: 'Run a runbook', write: true }, { name: 'Page on-call', write: true }, { name: 'Acknowledge alert', write: true }, { name: 'Restart a service', write: true }, { name: 'Open an incident', write: true },
];
const MODES = [{ id: 'on', label: 'On' }, { id: 'ask', label: 'Ask first' }, { id: 'off', label: 'Off' }];
const STEPS = ['Server', 'Sign-in', 'Headers', 'Review tools', 'Request review'];

/** Add custom integration: a full page, because a custom MCP server has several steps and a security review. */
export default function CustomIntegration() {
  const navigate = useNavigate();
  const { s } = useIntegrations();
  const [step, setStep] = useState<Step>(1);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [auth, setAuth] = useState<Auth>('oauth');
  const [identity, setIdentity] = useState('published');
  const [headers, setHeaders] = useState<{ k: string; v: string }[]>([]);
  const [modes, setModes] = useState<Record<string, ToolMode>>(() => Object.fromEntries(FOUND.map((t) => [t.name, t.write ? 'ask' : 'on'])));
  const [sent, setSent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const check = () => {
    const u = url.trim();
    if (!name.trim()) { setError('Give it a name your team will recognise.'); return; }
    if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(u)) { setError("Couldn't reach the server. It must be reachable over HTTPS on port 443 from the internet."); return; }
    if (allIntegrations(s).some((a) => a.custom && u.includes(a.custom.host))) { setError('You already have an integration with this URL.'); return; }
    setError(null);
    setChecking(true);
    timer.current = setTimeout(() => { setChecking(false); setStep(2); }, 1100);
  };

  const submit = () => {
    const host = url.trim().replace(/^https:\/\//, '').split('/')[0]!;
    integrationStore.addCustom({ id: `custom-${Date.now()}`, name: name.trim(), group: 'custom', about: 'Your own MCP server.', flow: 'custom', skills: {}, custom: { host, addedBy: user.name, tools: FOUND.length } });
    setSent(true);
  };

  if (sent) {
    return (
      <div className="ia-page">
        <PageHeader title="Sent for review" lede="Your IT security team reviews custom integrations before Digits can use them. You'll see the result here." />
        <div className="ia-actions"><TextButton variant="primary" type="button" onClick={() => navigate('/standalone/integrations')}>Back to Integrations</TextButton></div>
      </div>
    );
  }

  return (
    <div className="ia-page ia-custom">
      <PageHeader title="Add custom integration" lede="Connect your own MCP server so Digits can use your internal tools." />
      <ol className="ia-steps">
        {STEPS.map((label, i) => {
          const n = (i + 1) as Step;
          return (
            <li key={label} className={`ia-step${n === step ? ' is-on' : ''}${n < step ? ' is-done' : ''}`}>
              <span className="ia-step-n" aria-hidden="true">{n}</span>
              <div className="ia-step-main">
                <p className="ia-step-t">{label}</p>
                {n === step ? (
                  <div className="ia-step-b">
                    {n === 1 ? (
                      <>
                        <TextField label="Name" placeholder="Acme Ops MCP" value={name} onChange={(v) => setName(String(v ?? ''))} />
                        <TextField label="Server URL" placeholder="https://example.com/mcp" helpText="Use the URL exactly as your provider documents it, including the path. It must be reachable over HTTPS from the internet." hasError={Boolean(error)} errorMessage={error ?? undefined} value={url} onChange={(v) => setUrl(String(v ?? ''))} />
                        <div className="ia-actions"><TextButton variant="primary" type="button" loading={checking} onClick={check}>{checking ? 'Checking the server…' : 'Continue'}</TextButton></div>
                      </>
                    ) : n === 2 ? (
                      <>
                        <p className="ia-ok">Found {FOUND.length} tools. Sign-in detected: OAuth.</p>
                        <Segmented label="Sign-in method" value={auth} onChange={(v) => setAuth(v as Auth)} options={[{ id: 'oauth', label: 'OAuth' }, { id: 'key', label: 'API key or header' }, { id: 'none', label: 'No sign-in' }]} />
                        {auth === 'oauth' ? (
                          <div className="ia-radios" role="radiogroup" aria-label="How Workforce Studio identifies itself">
                            {[['published', 'Use our published identity (Recommended)'], ['register', 'Register automatically'], ['own', 'Use your own OAuth client']].map(([id, label]) => (
                              <label key={id}><input type="radio" name="identity" checked={identity === id} onChange={() => setIdentity(id!)} /> {label}</label>
                            ))}
                          </div>
                        ) : null}
                        <p className="ia-muted">Sign-in settings can't be changed after you add a server.</p>
                        <div className="ia-actions"><TextButton variant="secondary" type="button" onClick={() => setStep(1)}>Back</TextButton><TextButton variant="primary" type="button" onClick={() => setStep(3)}>Continue</TextButton></div>
                      </>
                    ) : n === 3 ? (
                      <>
                        <p className="ia-muted">For API keys and fixed credentials. Sent on every request. Everyone who uses this server shares this credential, so use one limited to what Digits should reach.</p>
                        {headers.map((h, i2) => (
                          <div key={i2} className="ia-header-row">
                            <TextField label="Header name" value={h.k} onChange={(v) => setHeaders((hs) => hs.map((x, j) => (j === i2 ? { ...x, k: String(v ?? '') } : x)))} />
                            <TextField label="Value" type="password" value={h.v} onChange={(v) => setHeaders((hs) => hs.map((x, j) => (j === i2 ? { ...x, v: String(v ?? '') } : x)))} />
                          </div>
                        ))}
                        <div><TextButton variant="secondary" size="mini" type="button" prefixIcon="Plus" onClick={() => setHeaders((hs) => [...hs, { k: '', v: '' }])}>Add header</TextButton></div>
                        <div className="ia-actions"><TextButton variant="secondary" type="button" onClick={() => setStep(2)}>Back</TextButton><TextButton variant="primary" type="button" onClick={() => setStep(4)}>Continue</TextButton></div>
                      </>
                    ) : n === 4 ? (
                      <>
                        <p className="ia-muted">{FOUND.length} tools found. Read tools start On, write tools start Ask first.</p>
                        <ul className="ia-tool-list">
                          {FOUND.map((t) => (
                            <li key={t.name} className="ia-tool">
                              <span className="ia-tool-copy"><b>{t.name}</b><small>{t.write ? 'Write' : 'Read'}</small></span>
                              <Segmented size="mini" label={`${t.name} access`} value={modes[t.name]!} onChange={(v) => setModes((m) => ({ ...m, [t.name]: v as ToolMode }))} options={MODES} />
                            </li>
                          ))}
                        </ul>
                        <div className="ia-actions"><TextButton variant="secondary" type="button" onClick={() => setStep(3)}>Back</TextButton><TextButton variant="primary" type="button" onClick={() => setStep(5)}>Continue</TextButton></div>
                      </>
                    ) : (
                      <>
                        <p>Your IT security team reviews custom integrations before Digits can use them.</p>
                        <div className="ia-actions"><TextButton variant="secondary" type="button" onClick={() => setStep(4)}>Back</TextButton><TextButton variant="primary" type="button" onClick={submit}>Add and request review</TextButton></div>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="ia-foot"><button type="button" className="sa-link" onClick={() => navigate('/standalone/integrations')}>Cancel</button></p>
    </div>
  );
}
