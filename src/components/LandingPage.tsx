import React from 'react';
import { Sparkles, Shield, Database, Brain, ArrowRight, Lock, MessageSquare, Compass, CheckCircle2 } from 'lucide-react';

interface LandingPageProps {
  onSignIn: () => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSignIn,
  isLoading,
  errorMessage,
}) => {
  return (
    <div id="landing-container" className="min-h-[calc(100vh-61px)] bg-[#0D0D0D] text-[#E5E5E5] flex flex-col justify-between selection:bg-[#C5A059]/30 selection:text-[#E8D8A6]">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
        {/* Top Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141414] border border-[#C5A059]/30 text-[#C5A059] text-xs font-semibold tracking-wider font-cinzel shadow-[0_0_15px_rgba(197,160,89,0.1)]">
            <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
            <span>Private AI Reflections with Gemini 3.6 &amp; Cloud Firestore</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#F5F5F3] leading-tight font-serif-display">
            A Calm Sanctuary for Your Thoughts &amp;{' '}
            <span className="text-[#C5A059] italic">AI-Guided Inquiries</span>
          </h1>

          <p className="text-base sm:text-lg text-[#9E9E9E] leading-relaxed max-w-2xl mx-auto font-sans">
            Reflect on your daily challenges, brainstorm creative possibilities, and synthesize deeper patterns. Every thought is encrypted and securely stored in your personal, isolated Firestore document space.
          </p>

          {/* Error Banner if Sign-In Failed */}
          {errorMessage && (
            <div className="p-3 bg-rose-950/50 border border-rose-800/60 rounded-xl text-rose-300 text-xs text-left max-w-md mx-auto">
              <p className="font-semibold mb-0.5">Authentication Note</p>
              <p>{errorMessage}</p>
            </div>
          )}

          {/* Call to action */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              id="google-signin-btn"
              onClick={onSignIn}
              disabled={isLoading}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#C5A059] via-[#E8D8A6] to-[#C5A059] hover:brightness-110 text-[#0D0D0D] font-bold text-sm flex items-center justify-center gap-3 transition-all duration-300 shadow-[0_0_20px_rgba(197,160,89,0.25)] border border-[#C5A059] disabled:opacity-50 cursor-pointer tracking-wide"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#0D0D0D] border-t-transparent rounded-full animate-spin" />
                  <span>Connecting with Google...</span>
                </>
              ) : (
                <>
                  {/* Google G Logo SVG */}
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.27 21.44 7.35 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.98 0 12c0 2.02.45 3.84 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.56 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                  <ArrowRight className="w-4 h-4 text-[#0D0D0D]" />
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-center gap-6 text-xs text-[#777777] pt-2">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#C5A059]" /> Owner-Bound Security Rules
            </span>
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#C5A059]" /> Multi-Turn Firestore Sync
            </span>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-16 sm:mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#141414] border border-[#262626] hover:border-[#C5A059]/40 rounded-2xl p-6 space-y-3 transition-all duration-300 hover:shadow-[0_0_20px_rgba(197,160,89,0.08)]">
            <div className="w-10 h-10 rounded-xl bg-[#1A1A1A] border border-[#C5A059]/30 flex items-center justify-center text-[#C5A059]">
              <Brain className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#E8D8A6] font-serif-display">
              Multi-Turn Gemini 3.6
            </h3>
            <p className="text-sm text-[#999999] leading-relaxed">
              Explore your thoughts with thoughtful reflection modes: Socratic deep dives, structured summarization, or creative brainstorming.
            </p>
          </div>

          <div className="bg-[#141414] border border-[#262626] hover:border-[#C5A059]/40 rounded-2xl p-6 space-y-3 transition-all duration-300 hover:shadow-[0_0_20px_rgba(197,160,89,0.08)]">
            <div className="w-10 h-10 rounded-xl bg-[#1A1A1A] border border-[#C5A059]/30 flex items-center justify-center text-[#C5A059]">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#E8D8A6] font-serif-display">
              User Data Isolation
            </h3>
            <p className="text-sm text-[#999999] leading-relaxed">
              All journal entries are strictly partitioned under <code className="text-xs bg-[#1A1A1A] px-1 py-0.5 rounded text-[#C5A059] border border-[#333333]">/users/{'{userId}'}/journals</code>, protected by Firestore security rules.
            </p>
          </div>

          <div className="bg-[#141414] border border-[#262626] hover:border-[#C5A059]/40 rounded-2xl p-6 space-y-3 transition-all duration-300 hover:shadow-[0_0_20px_rgba(197,160,89,0.08)]">
            <div className="w-10 h-10 rounded-xl bg-[#1A1A1A] border border-[#C5A059]/30 flex items-center justify-center text-[#C5A059]">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#E8D8A6] font-serif-display">
              Historical Retrospectives
            </h3>
            <p className="text-sm text-[#999999] leading-relaxed">
              Browse through your past reflections, search key insights, track emotional themes, and revisit your intellectual and personal growth.
            </p>
          </div>
        </div>

        {/* Workflow Steps */}
        <div className="mt-16 border-t border-[#1F1F1F] pt-12">
          <div className="text-center mb-8">
            <h2 className="text-lg font-bold text-[#E8D8A6] font-serif-display">How It Works</h2>
            <p className="text-xs text-[#777777]">Designed for focused reflection and zero cognitive friction</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-left">
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
              <span className="text-[#C5A059] font-cinzel text-xs font-bold">01</span>
              <p className="text-sm font-semibold text-[#E5E5E5] mt-1">Google Sign-In</p>
              <p className="text-xs text-[#777777] mt-1">Authenticate securely with zero stored passwords.</p>
            </div>
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
              <span className="text-[#C5A059] font-cinzel text-xs font-bold">02</span>
              <p className="text-sm font-semibold text-[#E5E5E5] mt-1">Write Your Entry</p>
              <p className="text-xs text-[#777777] mt-1">Express reflections, challenges, or raw ideas.</p>
            </div>
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
              <span className="text-[#C5A059] font-cinzel text-xs font-bold">03</span>
              <p className="text-sm font-semibold text-[#E5E5E5] mt-1">Gemini Feedback</p>
              <p className="text-xs text-[#777777] mt-1">Receive Socratic questions, summaries, or ideas.</p>
            </div>
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
              <span className="text-[#C5A059] font-cinzel text-xs font-bold">04</span>
              <p className="text-sm font-semibold text-[#E5E5E5] mt-1">Saved &amp; Isolated</p>
              <p className="text-xs text-[#777777] mt-1">Persisted in real-time to your private Firestore.</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-[#1F1F1F] py-6 text-center text-xs text-[#666666]">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ReflectAI &bull; Google Cloud Run &bull; Firebase Auth &bull; Cloud Firestore</span>
          <span className="text-[#C5A059]">Powered by Gemini 3.6 Flash</span>
        </div>
      </footer>
    </div>
  );
};
