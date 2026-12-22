import { Component, type ReactNode } from 'react';

/**
 * Catches anything the 3D farm throws (chunk failed to load, renderer could not start,
 * render error) and shows `fallback` instead of a white screen.
 */
export class FarmErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
