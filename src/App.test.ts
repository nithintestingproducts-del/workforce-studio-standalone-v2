import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');

describe('what loads first', () => {
  it('opens the Studio at /, not the component gallery', () => {
    expect(app).toContain('<Route path="/" element={<Navigate to="/discover/overview" replace />} />');
    expect(app).not.toContain('<Route path="/" element={<Overview />} />');
  });
  it('keeps the gallery as a developer page at /components', () => {
    expect(app).toContain('<Route path="/components" element={<Overview />} />');
  });
});
