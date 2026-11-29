import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

/**
 * ErrorBoundary component that catches JavaScript runtime errors anywhere in the
 * child component tree, logs them, and displays a nature-inspired fallback UI.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("AeroSense ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-b from-[#6EE7B7] via-[#34D399] to-[#059669] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-200/80 p-6 sm:p-8 shadow-2xl text-center space-y-4 animate-popupIn">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 shadow-inner">
              <AlertTriangle className="w-7 h-7 text-amber-600" />
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-forest-900 font-display">
                Something Encountered a Hiccup
              </h1>
              <p className="text-xs text-forest-600 mt-1.5 leading-relaxed">
                AeroSense hit an unexpected display issue, but your environmental sensors and settings are safe.
              </p>
            </div>

            {this.state.error && (
              <div className="bg-sage-50/80 border border-emerald-100 rounded-xl p-3 text-left max-h-28 overflow-y-auto">
                <p className="text-[11px] font-mono text-forest-800 break-words">
                  {this.state.error.message || "An unexpected error occurred."}
                </p>
              </div>
            )}

            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs transition-all flex items-center gap-1.5 shadow-xs"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm shadow-emerald-600/20"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload App</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
