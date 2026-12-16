import { describe, expect, it } from 'vitest';
import { SCENARIOS, createHandoff } from './data';
import { applyDestination, resolvePreview } from './resolve';

describe('resolvePreview', () => {
  it('sends a lockout to Identity and access, in the conversation', () => {
    const preview = resolvePreview(createHandoff(), SCENARIOS[0]);
    expect(preview.kind).toBe('go');
    if (preview.kind !== 'go') return;
    expect(preview.who).toBe('Identity and access');
    expect(preview.how).toBe('Join the conversation');
    expect(preview.because).toBe('MFA reset needs a person');
    expect(preview.message).toContain('Identity and access');
    expect(preview.message).toContain('in about 2 minutes');
  });

  it('holds a lockout until morning after hours', () => {
    const state = createHandoff();
    state.time = 'after';
    const preview = resolvePreview(state, SCENARIOS[0]);
    expect(preview.kind).toBe('go');
    if (preview.kind !== 'go') return;
    expect(preview.note).toBe('Team is offline. Held until morning.');
    expect(preview.message).toContain('at 09:00 next business day');
    expect(preview.how).toBe('Create a ticket');
  });

  it('does not hand off work the worker can finish', () => {
    expect(resolvePreview(createHandoff(), SCENARIOS[4])).toEqual({ kind: 'none' });
  });

  it('keeps a confidential report with the named person', () => {
    const preview = resolvePreview(createHandoff(), SCENARIOS[2]);
    expect(preview.kind).toBe('go');
    if (preview.kind !== 'go') return;
    expect(preview.who).toBe('Daniel Okafor (Employee Relations)');
    expect(preview.confidential).toBe(true);
    expect(preview.because).toBe('confidential conduct report');
  });

  it('carries on when the matching reason is turned off', () => {
    const state = createHandoff();
    state.opts.sensitive = false;
    expect(resolvePreview(state, SCENARIOS[2])).toEqual({ kind: 'off', name: 'Sensitive topics' });
  });

  it('routes a VIP through the topic while VIP routing is off', () => {
    const preview = resolvePreview(createHandoff(), SCENARIOS[7]);
    expect(preview.kind).toBe('go');
    if (preview.kind !== 'go') return;
    expect(preview.who).toBe('Asset Desk');
    expect(preview.vipOff).toBe(true);
    expect(preview.because).toBe('VIP requester');
  });

  it('uses the backup when nobody answers', () => {
    const state = createHandoff();
    state.time = 'none';
    const preview = resolvePreview(state, SCENARIOS[0]);
    expect(preview.kind).toBe('go');
    if (preview.kind !== 'go') return;
    expect(preview.who).toBe('Security Ops');
    expect(preview.note).toBe('Nobody was available, so the backup got it.');
  });

  it('sends a critical incident to the on-call rota', () => {
    const preview = resolvePreview(createHandoff(), SCENARIOS[3]);
    expect(preview.kind).toBe('go');
    if (preview.kind !== 'go') return;
    expect(preview.who).toBe('Major Incident Manager rota');
    expect(preview.how).toBe('Join the conversation');
    expect(preview.because).toBe('critical priority');
  });
});

describe('applyDestination', () => {
  it('turns an external system into a redirect', () => {
    const row = createHandoff().rows[0];
    const next = applyDestination(row, 'external|Procurement request form (Coupa)');
    expect(next.target).toBe('Procurement request form (Coupa)');
    expect(next.tt).toBe('external');
    expect(next.method).toBe('redirect');
    expect(next.strategy).toBe('');
  });

  it('turns on-call into joining the conversation', () => {
    const next = applyDestination(createHandoff().rows[0], 'oncall|SecOps on-call');
    expect(next.method).toBe('live');
    expect(next.target).toBe('SecOps on-call');
  });

  it('returns a redirect to a ticket when the destination is a team', () => {
    const finance = createHandoff().rows.find((item) => item.id === 'finance')!;
    const next = applyDestination(finance, 'group|Procurement');
    expect(next.method).toBe('ticket');
    expect(next.strategy).toBe('Round robin');
  });

  it('turns a special case off', () => {
    const vip = createHandoff().exc.find((item) => item.id === 'vip')!;
    expect(applyDestination(vip, 'off').on).toBe(false);
  });
});
