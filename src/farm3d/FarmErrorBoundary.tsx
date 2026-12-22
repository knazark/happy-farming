import { Component, type ReactNode } from 'react';
import { markUnavailable } from './viewMode';

/**
 * Catches anything the 3D view throws (chunk failed to load, renderer could not start,
 * render error) and drops the session to the 2D farm instead of a white screen.
 */
export class FarmErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    markUnavailable();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
