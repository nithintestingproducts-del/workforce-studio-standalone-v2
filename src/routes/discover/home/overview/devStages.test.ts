import { describe, expect, it, vi } from 'vitest';
import { currentStage, experienceControl, HOME_STAGES, isHomeStage } from './devStages';
import { presetState } from './mock';
import type { PresetId } from './types';

const build = (mode: 'pre' | 'live', preset: PresetId) => {
  const setMode = vi.fn();
  const applyPreset = vi.fn();
  const control = experienceControl({ mode, overview: presetState(preset), setMode, applyPreset });
  return { control, setMode, applyPreset };
};

describe('The state card outside worker pages', () => {
  it('offers exactly Setup and Live, for everyone (Issue is gone)', () => {
    const { control } = build('pre', 'notStarted');
    expect(control.stages).toEqual([
      { id: 'notStarted', label: 'Setup' },
      { id: 'live', label: 'Live' },
    ]);
    expect(HOME_STAGES.map((stage) => stage.label)).toEqual(['Setup', 'Live']);
    expect(isHomeStage('issue')).toBe(false);
    expect(isHomeStage('firstWeek')).toBe(false);
    expect(isHomeStage('partial')).toBe(false);
  });

  it('Setup sets mode pre with the notStarted preset; Live sets mode live with its preset', () => {
    const a = build('live', 'live');
    a.control.select('notStarted');
    expect(a.setMode).toHaveBeenCalledWith('pre');
    expect(a.applyPreset).toHaveBeenCalledWith('notStarted');
    const b = build('pre', 'notStarted');
    b.control.select('live');
    expect(b.setMode).toHaveBeenCalledWith('live');
    expect(b.applyPreset).toHaveBeenCalledWith('live');
    const c = build('live', 'live');
    c.control.select('issue');
    expect(c.applyPreset).not.toHaveBeenCalled();
  });

  it('ignores a state that is not offered', () => {
    const { control, setMode } = build('pre', 'notStarted');
    control.select('firstWeek');
    expect(setMode).not.toHaveBeenCalled();
  });

  it('shows the current state, and reads a leftover First week as Live', () => {
    expect(build('pre', 'notStarted').control).toMatchObject({ currentId: 'notStarted', currentLabel: 'Setup' });
    expect(build('live', 'live').control).toMatchObject({ currentId: 'live', currentLabel: 'Live' });
    expect(currentStage('live', presetState('firstWeek'))).toBe('live');
    expect(currentStage('pre', presetState('notStarted'))).toBe('notStarted');
  });
});
