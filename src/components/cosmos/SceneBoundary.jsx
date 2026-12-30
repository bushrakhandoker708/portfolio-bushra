import { Component } from "react";

/** A 3D piece that fails (no WebGL, a lost download) disappears; the page stays. */
export default class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}
