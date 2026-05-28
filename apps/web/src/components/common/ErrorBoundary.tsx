import { Component, type ReactNode } from "react"

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary caught an error:", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#1B3A6B] to-[#0F2440] text-white p-6">
          <h1 className="text-2xl font-bold mb-4">Une erreur est survenue</h1>
          <p className="text-white/70 mb-6 text-center max-w-md">
            L'application a rencontré un problème inattendu. Veuillez recharger la page ou retourner à l'accueil.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#2E86C1] hover:bg-[#2872a5] rounded-md text-white font-medium transition-colors"
          >
            Recharger la page
          </button>
          {this.state.error && (
            <pre className="mt-6 text-xs text-white/50 bg-black/20 p-4 rounded-md max-w-full overflow-auto">
              {this.state.error.message}
            </pre>
          )}
        </div>
      )
    }

    return this.props.children
  }
}
