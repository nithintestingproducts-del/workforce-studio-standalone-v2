import { describe, expect, it } from 'vitest';
import { appGroups } from '../lib/studio';
import { permissionsFor } from './connectPermissions';

describe('What each app is asked for when it connects', () => {
  it('every connector on the Connectors page says what Workforce Studio can view and do', () => {
    for (const app of appGroups.filter((group) => group.kind === 'connector').flatMap((group) => group.apps)) {
      const perms = permissionsFor(app, `Let your workers reach ${app}.`);
      expect(perms.view.title, app).not.toBe(`Content and info in ${app}`);
      expect(perms.view.details.length, app).toBeGreaterThan(0);
      expect(perms.act.details.length, app).toBeGreaterThan(0);
    }
  });

  it('an app with no entry gets the plain version, with its own name and its page line', () => {
    expect(permissionsFor('Notion', 'Pages and databases.')).toMatchObject({ view: { title: 'Content and info in Notion', details: ['Pages and databases.'] }, act: { title: 'Perform actions in Notion' } });
  });

  it('only Google apps carry the Google API policy line', () => {
    expect(permissionsFor('Google Drive', '').google).toBe(true);
    expect(permissionsFor('Slack', '').google).toBeUndefined();
  });
});
