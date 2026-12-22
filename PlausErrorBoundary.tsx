import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PlausLogo } from './PlausLogo';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class PlausErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully inside Plaus.Production
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh w-full bg-[#0C0C0E] text-[#F5F2EC] flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-3xl bg-[#141418] border border-white/10 p-8 text-center space-y-4">
            <div className="flex justify-center">
              <PlausLogo size={42} accentColor="#E8A054" />
            </div>
            <h1 className="font-display text-2xl">Let’s steady the moment</h1>
            <p className="text-xs text-[#9E978B] leading-relaxed">
              Something hiccuped inside this view. Your notes, reminders, and memories are safely saved.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 min-h-[44px] rounded-full text-xs font-medium bg-[#E8A054] text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer"
            >
              Reload Plaus
            </button>
            <p className="text-[10px] tracking-widest uppercase text-[#6D675D] pt-2">
              Plaus.Production
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
