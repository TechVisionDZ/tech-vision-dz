import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

// Catches render/loading errors (e.g. a failing lazy route chunk) so a single
// page cannot crash the whole app, and lets the user recover.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, info.componentStack)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="route-error" role="alert">
          <h1>حدث خطأ غير متوقع</h1>
          <p>تعذر عرض هذه الصفحة بسبب مشكلة مؤقتة.</p>
          <button type="button" onClick={() => this.setState({ hasError: false })}>
            إعادة المحاولة
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
