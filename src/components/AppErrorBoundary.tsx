import { Component, type ErrorInfo, type ReactNode } from 'react';

/*
  The last net under the whole app. If a screen throws while it draws, the person sees what happened and one way out, not a white page.
  "Reset the demo" clears what this browser remembers (the demo state, the Improve marks, saved procedures) and reloads, which is the usual
  fix when an older saved state no longer fits a newer build.
*/
export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) { return { error }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Left in the console so it can be copied into a bug report.
    console.error('Studio crashed while drawing a screen:', error, info.componentStack);
  }

  private reset = () => {
    try { window.localStorage.clear(); window.sessionStorage.clear(); } catch { /* nothing to clear */ }
    window.location.assign('/discover/overview');
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div role="alert" style={{ maxWidth: 560, margin: '12vh auto', padding: 24, font: '14px/20px Inter, system-ui, sans-serif', color: 'var(--color-text-primary, #12344d)' }}>
        <h1 style={{ margin: '0 0 8px', fontSize: 20, lineHeight: '28px' }}>Something went wrong on this screen</h1>
        <p style={{ margin: '0 0 16px', color: 'var(--color-text-secondary, #475569)' }}>Resetting the demo clears what this browser remembers and starts again from the overview. If it keeps happening, copy the line below and send it on.</p>
        <pre style={{ margin: '0 0 16px', padding: 12, overflow: 'auto', background: 'var(--color-fill-container, #f6f7f8)', borderRadius: 8, fontSize: 12, lineHeight: '16px', whiteSpace: 'pre-wrap' }}>{String(error.message || error)}</pre>
        <button type="button" onClick={this.reset} style={{ height: 32, padding: '0 16px', borderRadius: 8, border: 0, background: 'var(--color-fill-brand, #2c5cc5)', color: '#fff', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Reset the demo</button>
      </div>
    );
  }
}
