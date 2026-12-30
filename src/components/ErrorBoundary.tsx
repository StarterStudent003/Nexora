import { Component, type ReactNode } from 'react'
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() { return this.state.error ? <button className="m-8" onClick={() => location.reload()}>Something broke. Tap to reload.</button> : this.props.children }
}
