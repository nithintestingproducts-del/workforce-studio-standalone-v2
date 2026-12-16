import { useId, useState } from 'react';
import { Icon, Select, SliderPanel, Tag, TextAreaField, TextButton } from '@freshworks/dew-components';
import { FS_ACCOUNT_USERS } from '../../../../../lib/studio';
import type { Rec } from './kcRecs';
import './kc-assign.css';

/*
  Assign an insight to a person. The flow follows the Figma: the person icon on a card opens "Create a ticket and assign an agent";
  Assign creates the ticket (with the AI-generated insight in its description) and the card shows who has it; a link on the card
  and in the toast opens the ticket. Example data: no real ticket is created.
*/

export const FIRST_TICKET = 1093;
export type Assigned = { ticket: number; agent: string; workspace: string; subject: string };
export const ticketId = (n: number) => `#INC-${n}`;
export const ticketSubject = (rec: Rec) => `Knowledge Content Recommendation: ${rec.title.replace(/^Update “|”$/g, '')}`;

// One workspace for now: IT, chosen from the start.
const WORKSPACES = [{ value: 'it', label: 'IT' }];
const GROUPS = [{ value: 'service-desk', label: 'Service Desk' }, { value: 'knowledge', label: 'Knowledge team' }, { value: 'l2', label: 'L2 Support' }];
const AGENTS = FS_ACCOUNT_USERS.slice(0, 6).map((user) => ({ value: user.id, label: user.name }));
/** Recent tickets the insight rests on. The card says how many in total. */
const RECENT = [9384, 9334, 9271, 9215, 9179, 9123, 9098, 9072, 9035, 8999];

function Field({ label, required, id, children }: { label: string; required?: boolean; id: string; children: React.ReactNode }) {
  return (
    <div className="ka-field">
      <label htmlFor={id}>{label}{required ? <i aria-hidden="true">*</i> : null}</label>
      {children}
    </div>
  );
}

/** The ticket description: a note you can edit, then what Knowledge Curator attaches (the article and the tickets behind it). */
function Attachment({ rec, link }: { rec: Rec; link?: { label: string; icon: string } }) {
  return (
    <div className="ka-attach">
      <p className="ka-ai"><Icon name="MagicWand" size="sm" color="currentColor" /><b>AI generated</b><span>Valid till 20th June, 2026</span></p>
      <a className="ka-art" href={rec.url} target="_blank" rel="noopener noreferrer">
        <span className="ka-art-ic" aria-hidden="true"><Icon name={(link?.icon ?? 'Article') as never} size="md" color="currentColor" /></span>
        <span><b>{rec.title.replace(/^Update “|”$/g, '')}</b><small>{link?.label ?? 'View article'} <Icon name="ArrowSlantUp" size="sm" color="currentColor" /></small></span>
      </a>
      <div className="ka-tix">
        <b>Based on tickets</b>
        <small>Total tickets referred {rec.basis} | Showing {Math.min(10, rec.basis)} recent tickets</small>
        <ul>{RECENT.slice(0, Math.min(10, rec.basis)).map((n) => <li key={n}>{ticketId(n)}</li>)}</ul>
      </div>
    </div>
  );
}

/** Create a ticket and assign an agent. Workspace and agent are needed; the group is optional. Assign shows a spinner, then closes. */
/** `subject` and `link` let another worker's insight (an Automation Architect workflow) use the same panel; they default to Knowledge Curator's words. */
export function AssignSlider({ rec, onClose, onAssigned, subject, link, note: firstNote }: { rec: Rec; onClose: () => void; onAssigned: (assigned: Omit<Assigned, 'ticket'>) => void; subject?: string; link?: { label: string; icon: string }; note?: string }) {
  const ids = { workspace: useId(), group: useId(), agent: useId() };
  const [workspace, setWorkspace] = useState<string | null>('it');
  const [group, setGroup] = useState<string | null>(null);
  const [agent, setAgent] = useState<string | null>(null);
  const [note, setNote] = useState(firstNote ?? 'Hey, can you take a look at this article suggested by AI?');
  const [busy, setBusy] = useState(false);
  // The panel is a dialog in the browser's top layer, so a list opened outside it would sit hidden behind it. The lists open inside it instead.
  const [host, setHost] = useState<HTMLElement | null>(null);
  const list = { portalTarget: host, positioner: { strategy: 'fixed' as const } };
  const ready = !!workspace && !!agent && note.trim() !== '';

  const assign = () => {
    if (!ready || busy) return;
    setBusy(true);
    window.setTimeout(() => onAssigned({ agent: AGENTS.find((item) => item.value === agent)!.label, workspace: WORKSPACES.find((item) => item.value === workspace)!.label, subject: subject ?? ticketSubject(rec) }), 900);
  };

  return (
    // The lists open outside the panel, so a click in one must not count as a click outside it. The X, Close and Escape still close it.
    <SliderPanel open dismissOnClickOutside={false} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={busy ? () => undefined : onClose} aria-label="Create a ticket and assign an agent">
        <SliderPanel.Content.Heading customHeader={<div className="ka-head"><h3>Create a ticket and assign an agent</h3><p>Agent can review and work on it.</p></div>} />
        <SliderPanel.Content.Body className="ka-body">
          <Field label="Workspace" required id={ids.workspace}>
            <Select id={ids.workspace} options={WORKSPACES} value={WORKSPACES.find((item) => item.value === workspace) ?? null} placeholder="--" {...list} onValueChange={(next) => setWorkspace(next ? String(next.value) : null)} />
          </Field>
          <Field label="Group" id={ids.group}>
            <Select id={ids.group} options={GROUPS} value={GROUPS.find((item) => item.value === group) ?? null} placeholder="--" {...list} onValueChange={(next) => setGroup(next ? String(next.value) : null)} />
          </Field>
          <Field label="Agent" required id={ids.agent}>
            <Select id={ids.agent} options={AGENTS} value={AGENTS.find((item) => item.value === agent) ?? null} placeholder="--" {...list} onValueChange={(next) => setAgent(next ? String(next.value) : null)} />
          </Field>
          <div className="ka-field">
            <span className="ka-lab" id="ka-desc">Description<i aria-hidden="true">*</i></span>
            <div className="ka-desc" role="group" aria-labelledby="ka-desc">
              <TextAreaField>
                <TextAreaField.TextArea noBorder rows={2} aria-label="Message to the agent" value={note} onChange={(next) => setNote(String(next ?? ''))} />
              </TextAreaField>
              <Attachment rec={rec} link={link} />
            </div>
          </div>
          <div ref={setHost} />
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="ka-foot">
          <TextButton variant="secondary" type="button" disabled={busy} onClick={onClose}>Close</TextButton>
          <TextButton variant="primary" type="button" disabled={!ready} loading={busy} onClick={assign}>Assign</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

/** The ticket that was created, as it opens in Freshservice: who it is with, and the insight in its description. */
export function TicketSlider({ rec, assigned, onClose }: { rec: Rec; assigned: Assigned; onClose: () => void }) {
  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`Ticket ${ticketId(assigned.ticket)}`}>
        <SliderPanel.Content.Body className="ka-body ka-ticket">
          <p className="ka-note-top" role="note"><Icon name="CircleInfo" size="sm" color="currentColor" />This screen opens in the ticket view. It is shown here only for the ticket created state.</p>
          <p className="ka-crumb">Tickets <i aria-hidden="true">›</i> <b>{ticketId(assigned.ticket)}</b></p>
          <div className="ka-t-top">
            <Tag variant="blue">Open</Tag>
            <h3>{assigned.subject}</h3>
            <p>Reported just now via AI Studio</p>
          </div>
          <dl className="ka-props">
            <div><dt>Workspace</dt><dd>{assigned.workspace}</dd></div>
            <div><dt>Agent</dt><dd>{assigned.agent}</dd></div>
            <div><dt>Source</dt><dd>AI Studio</dd></div>
            <div><dt>Type</dt><dd>Incident</dd></div>
            <div><dt>Priority</dt><dd>Low</dd></div>
          </dl>
          <h4 className="ka-t-h">Description</h4>
          <div className="ka-desc is-read">
            <p className="ka-note">Hey, can you take a look at this article suggested by AI?</p>
            <Attachment rec={rec} />
          </div>
        </SliderPanel.Content.Body>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
