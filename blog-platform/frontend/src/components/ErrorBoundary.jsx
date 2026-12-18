import { Component } from 'react';

/** Catches rendering errors so one broken component does not blank the whole site. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Render error', error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ paddingBlock: 'var(--space-9)', textAlign: 'center' }} role="alert">
          <h1 className="page-title">Something went wrong</h1>
          <p className="lede" style={{ marginTop: 'var(--space-4)' }}>An unexpected error interrupted this page.</p>
          <p style={{ marginTop: 'var(--space-6)' }}>
            <a className="btn" href="/">Return to the front page</a>
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
