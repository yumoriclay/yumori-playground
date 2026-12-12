import { Component, type ReactNode } from 'react';
import { dictionaries } from '../translations';
import { loadSettings } from '../services/progress';

interface State {
  error: boolean;
}

const RELOAD_KEY = 'yumori-playground:recovered';

/**
 * Keeps one broken screen from blanking the whole app.
 * A file missing after an app update is fixed by one automatic reload;
 * anything else shows a friendly retry card.
 */
export default class PageBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: false };

  static getDerivedStateFromError(): State {
    return { error: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[Yumori] page error', error);
    const msg = String((error as Error)?.message ?? error);
    const staleFile = /dynamically imported module|Importing a module script failed|Failed to fetch|Loading chunk/i.test(msg);
    if (staleFile && !sessionStorage.getItem(RELOAD_KEY)) {
      sessionStorage.setItem(RELOAD_KEY, '1');
      window.location.reload();
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const t = dictionaries[loadSettings().lang] ?? dictionaries.en;
    return (
      <div className="page page-error" role="alert">
        <p className="page-error-face" aria-hidden="true">( ˘･ω･˘ )</p>
        <h1>{t.common.oops}</h1>
        <p>{t.common.oopsBody}</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          {t.common.retry}
        </button>
      </div>
    );
  }
}
