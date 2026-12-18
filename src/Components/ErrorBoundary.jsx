// src/Components/ErrorBoundary.jsx — never leave visitors on a blank page.
// After a new release, a tab opened earlier can ask for page files that no longer
// exist; we reload once to pick up the new version. Anything else shows a friendly message.
import React from "react";

const RELOAD_KEY = "rb_chunk_reload";
const isChunkError = (e) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch|ChunkLoadError|Loading chunk/i.test(
    `${e?.name} ${e?.message}`
  );

export default class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
    if (isChunkError(error) && !sessionStorage.getItem(RELOAD_KEY)) {
      sessionStorage.setItem(RELOAD_KEY, "1");
      window.location.reload();
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <span className="crash-mark" aria-hidden="true">✦</span>
        <h1 className="h2">Something didn't <em>load</em></h1>
        <p className="muted">The site may have just been updated. Reloading usually fixes it.</p>
        <button className="btn" onClick={() => window.location.reload()}><span>Reload page</span></button>
        <details className="crash-details">
          <summary>Technical details</summary>
          <code>{String(this.state.error?.message || this.state.error).slice(0, 400)}</code>
        </details>
      </div>
    );
  }
}
