import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Copy,
  Check,
  Tag,
  Smile,
  RefreshCw,
  Sliders,
  Compass,
  Lightbulb,
  FileText,
  HelpCircle,
  AlertCircle,
  Menu,
} from 'lucide-react';
import { JournalEntry, JournalMessage, ReflectionMode } from '../types';
import { formatDate, formatTime } from '../lib/utils';

interface WorkspaceProps {
  entry: JournalEntry;
  onUpdateEntry: (updated: JournalEntry) => void;
  onSendPrompt: (promptText: string, mode: ReflectionMode) => Promise<void>;
  onGenerateSummary: () => Promise<void>;
  isGenerating: boolean;
  saveStatus: 'saved' | 'saving' | 'error';
  errorMessage: string | null;
  onRetrySave: () => void;
  onToggleSidebar: () => void;
}

const INSPIRATION_SPARKS = [
  { text: 'What drained or fueled my energy today?', mode: 'reflect' as const },
  { text: 'A decision I am grappling with right now is...', mode: 'brainstorm' as const },
  { text: 'Help me summarize and extract lessons from this situation', mode: 'summarize' as const },
  { text: 'What underlying assumptions am I making here?', mode: 'deepen' as const },
];

const MODES: { id: ReflectionMode; label: string; icon: any; desc: string }[] = [
  {
    id: 'reflect',
    label: 'Mindful Reflection',
    icon: Compass,
    desc: 'Empathetic listening and open Socratic inquiries',
  },
  {
    id: 'brainstorm',
    label: 'Brainstorm Ideas',
    icon: Lightbulb,
    desc: 'Fresh creative angles, experiments, and actionable next steps',
  },
  {
    id: 'summarize',
    label: 'Synthesis & Takeaways',
    icon: FileText,
    desc: 'Extract key themes, root insights, and clear summaries',
  },
  {
    id: 'deepen',
    label: 'Deep Inquiry',
    icon: HelpCircle,
    desc: 'Examine core beliefs, blind spots, and underlying values',
  },
];

const MOODS = [
  { id: 'calm', label: 'Calm', emoji: '🌿' },
  { id: 'creative', label: 'Creative', emoji: '💡' },
  { id: 'focused', label: 'Focused', emoji: '🎯' },
  { id: 'grateful', label: 'Grateful', emoji: '🙏' },
  { id: 'energized', label: 'Energized', emoji: '🚀' },
  { id: 'overwhelmed', label: 'Overwhelmed', emoji: '🌧️' },
];

export const Workspace: React.FC<WorkspaceProps> = ({
  entry,
  onUpdateEntry,
  onSendPrompt,
  onGenerateSummary,
  isGenerating,
  saveStatus,
  errorMessage,
  onRetrySave,
  onToggleSidebar,
}) => {
  const [inputText, setInputText] = useState('');
  const [activeMode, setActiveMode] = useState<ReflectionMode>('reflect');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState('');
  const [showTagField, setShowTagField] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entry.messages, isGenerating]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSend = async () => {
    if (!inputText.trim() || isGenerating) return;
    const text = inputText;
    setInputText('');
    await onSendPrompt(text, activeMode);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    const cleanTag = newTagInput.trim().replace(/^#/, '');
    if (cleanTag && !entry.tags.includes(cleanTag)) {
      onUpdateEntry({
        ...entry,
        tags: [...entry.tags, cleanTag],
      });
      setNewTagInput('');
      setShowTagField(false);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onUpdateEntry({
      ...entry,
      tags: entry.tags.filter((t) => t !== tagToRemove),
    });
  };

  return (
    <main
      id="workspace-main"
      className="flex-1 flex flex-col h-[calc(100vh-61px)] bg-[#0D0D0D] text-[#E5E5E5] overflow-hidden relative selection:bg-[#C5A059]/30 selection:text-[#E8D8A6]"
    >
      {/* Top Entry Meta Bar */}
      <div className="border-b border-[#262626] bg-[#111111] px-4 sm:px-6 py-3 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-1.5 text-[#888888] hover:text-[#E5E5E5] bg-[#1A1A1A] rounded-lg shrink-0 cursor-pointer border border-[#262626]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <input
              id="entry-title-input"
              type="text"
              value={entry.title}
              onChange={(e) =>
                onUpdateEntry({
                  ...entry,
                  title: e.target.value,
                })
              }
              placeholder="Title of reflection..."
              className="font-serif-display font-bold text-base sm:text-lg text-[#F5F5F3] bg-transparent border-b border-transparent hover:border-[#333333] focus:border-[#C5A059] focus:outline-none w-full py-0.5 truncate transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Auto AI Title & Summary Action */}
            <button
              id="auto-summarize-btn"
              onClick={onGenerateSummary}
              disabled={isGenerating || entry.messages.length === 0}
              title="Generate Title & AI Synthesis"
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-[#161616] hover:bg-[#202020] text-[#C5A059] rounded-lg border border-[#C5A059]/40 transition-all disabled:opacity-40 cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
              <span className="hidden sm:inline">AI Synthesis</span>
            </button>

            {/* Save Status Badge */}
            <div className="text-[11px] flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#161616] border border-[#262626]">
              {saveStatus === 'saving' && (
                <span className="text-[#C5A059] flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Saving...
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="text-[#C5A059] flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#C5A059]" /> Saved
                </span>
              )}
              {saveStatus === 'error' && (
                <button
                  onClick={onRetrySave}
                  className="text-rose-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <AlertCircle className="w-3 h-3" /> Save Error &bull; Retry
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mood & Tags Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-[#1F1F1F]">
          {/* Mood Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[#777777] text-[11px] font-medium hidden sm:inline">Mood:</span>
            {MOODS.map((m) => {
              const isSelected = entry.mood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() =>
                    onUpdateEntry({
                      ...entry,
                      mood: m.id,
                    })
                  }
                  className={`px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#C5A059]/20 text-[#E8D8A6] border border-[#C5A059]/40 font-medium'
                      : 'bg-[#161616] text-[#888888] hover:text-[#E5E5E5] border border-transparent'
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tags */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {entry.tags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] bg-[#161616] text-[#E8D8A6] px-2 py-0.5 rounded-full flex items-center gap-1 border border-[#262626]"
              >
                #{tag}
                <button
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-rose-400 text-[#777777] cursor-pointer"
                >
                  &times;
                </button>
              </span>
            ))}

            {showTagField ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  placeholder="tag name..."
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  autoFocus
                  className="bg-[#141414] text-[#E5E5E5] text-[11px] px-2 py-0.5 rounded border border-[#C5A059] focus:outline-none w-20"
                />
                <button
                  onClick={handleAddTag}
                  className="text-[#C5A059] text-xs px-1 hover:underline cursor-pointer"
                >
                  Add
                </button>
                <button
                  onClick={() => setShowTagField(false)}
                  className="text-[#777777] text-xs hover:text-[#CCCCCC] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowTagField(true)}
                className="text-[10px] text-[#888888] hover:text-[#C5A059] flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-dashed border-[#333333] hover:border-[#C5A059]/50 transition-colors cursor-pointer"
              >
                <Tag className="w-2.5 h-2.5" />
                <span>+ Tag</span>
              </button>
            )}
          </div>
        </div>

        {/* Synthesis Banner if present */}
        {entry.summary && (
          <div className="mt-1 p-3 rounded-xl bg-[#19150E] border border-[#C5A059]/30 text-xs text-[#E8D8A6] leading-relaxed flex items-start gap-2.5 shadow-sm">
            <Sparkles className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-serif-display font-bold text-[#E8D8A6]">Executive Synthesis: </span>
              <span className="text-[#D4AF37]">{entry.summary}</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Conversation / Journal Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Error notification if database or API had issues */}
        {errorMessage && (
          <div className="p-3 bg-rose-950/60 border border-rose-800/70 rounded-xl text-rose-300 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={onRetrySave}
              className="px-2.5 py-1 bg-rose-800 hover:bg-rose-700 text-rose-100 rounded-md font-medium text-xs shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty state sparks */}
        {entry.messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-8 sm:py-12 text-center space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-[#141414] border border-[#C5A059]/30 flex items-center justify-center mx-auto text-[#C5A059] shadow-[0_0_15px_rgba(197,160,89,0.15)]">
              <Compass className="w-6 h-6 text-[#C5A059]" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#F5F5F3] font-serif-display">
                Begin Today&apos;s Reflection
              </h3>
              <p className="text-xs sm:text-sm text-[#888888] max-w-md mx-auto">
                Write freely about what is on your mind, or select an inquiry spark below to begin an interactive dialogue with Gemini.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {INSPIRATION_SPARKS.map((spark, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveMode(spark.mode);
                    setInputText(spark.text);
                    textareaRef.current?.focus();
                  }}
                  className="p-3.5 rounded-xl bg-[#141414] hover:bg-[#1A1A1A] border border-[#262626] hover:border-[#C5A059]/50 text-left transition-all text-xs text-[#CCCCCC] hover:text-[#FFFFFF] group space-y-1.5 cursor-pointer shadow-xs hover:shadow-[0_0_15px_rgba(197,160,89,0.08)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[#C5A059] font-cinzel">
                      {spark.mode}
                    </span>
                    <Sparkles className="w-3 h-3 text-[#555555] group-hover:text-[#C5A059] transition-colors" />
                  </div>
                  <p className="font-medium text-[#E5E5E5]">{spark.text}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          entry.messages.map((message) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                id={`msg-${message.id}`}
                className={`flex gap-3 max-w-3xl ${
                  isUser ? 'ml-auto justify-end' : 'mr-auto justify-start'
                }`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C5A059] via-[#E8D8A6] to-[#8C6D32] flex items-center justify-center text-[#0D0D0D] shrink-0 mt-0.5 shadow-[0_0_10px_rgba(197,160,89,0.2)]">
                    <Bot className="w-4 h-4 text-[#0D0D0D]" />
                  </div>
                )}

                <div
                  className={`relative group rounded-2xl p-4 sm:p-5 max-w-[88%] sm:max-w-[80%] text-sm ${
                    isUser
                      ? 'bg-[#1C1C1C] border border-[#2E2E2E] text-[#F5F5F3]'
                      : 'bg-[#131313] border border-[#262626] text-[#E5E5E5] shadow-sm'
                  }`}
                >
                  {/* Message Header */}
                  <div className="flex items-center justify-between gap-4 mb-2 pb-1.5 border-b border-[#262626] text-[11px] text-[#777777]">
                    <span className="font-semibold text-[#C5A059] font-cinzel">
                      {isUser ? 'You' : 'Gemini 3.6 Flash'}
                    </span>
                    <div className="flex items-center gap-2">
                      {message.mode && (
                        <span className="px-1.5 py-0.2 rounded bg-[#0D0D0D] text-[10px] text-[#C5A059] font-medium border border-[#262626]">
                          {message.mode}
                        </span>
                      )}
                      <span>{formatTime(message.timestamp)}</span>
                      <button
                        onClick={() => handleCopy(message.content, message.id)}
                        className="text-[#666666] hover:text-[#E5E5E5] p-0.5 rounded cursor-pointer"
                        title="Copy message"
                      >
                        {copiedId === message.id ? (
                          <Check className="w-3 h-3 text-[#C5A059]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Message Body with Markdown */}
                  <div className="markdown-body text-xs sm:text-sm leading-relaxed space-y-2">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-lg bg-[#222222] border border-[#333333] flex items-center justify-center text-[#E5E5E5] shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-[#C5A059]" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Active Generation Indicator */}
        {isGenerating && (
          <div className="flex gap-3 max-w-3xl mr-auto justify-start animate-fade-in">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C5A059] via-[#E8D8A6] to-[#8C6D32] flex items-center justify-center text-[#0D0D0D] shrink-0 mt-0.5 shadow-[0_0_10px_rgba(197,160,89,0.2)]">
              <Bot className="w-4 h-4 text-[#0D0D0D] animate-pulse" />
            </div>
            <div className="bg-[#141414] border border-[#262626] rounded-2xl p-4 text-xs text-[#A3A3A3] flex items-center gap-3">
              <div className="w-4 h-4 border-2 border-[#C5A059] border-t-transparent rounded-full animate-spin" />
              <span>Gemini is reflecting on your input and synthesizing insights...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input & Reflection Controller Area */}
      <div className="border-t border-[#262626] bg-[#0E0E0E]/90 backdrop-blur-md px-4 sm:px-6 py-3.5 space-y-2.5 shrink-0">
        {/* Mode Selector Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-[11px] text-[#777777] font-medium mr-1 hidden sm:inline">
            Mode:
          </span>
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const isActive = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setActiveMode(mode.id)}
                title={mode.desc}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#C5A059]/20 text-[#E8D8A6] border border-[#C5A059]/50 font-medium'
                    : 'bg-[#141414] text-[#888888] hover:text-[#E5E5E5] border border-[#262626]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        {/* Input Bar */}
        <div className="relative flex items-end gap-2 bg-[#141414] border border-[#262626] focus-within:border-[#C5A059] rounded-xl p-2 transition-colors">
          <textarea
            id="reflection-input"
            ref={textareaRef}
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Write your thought or reflection (Mode: ${activeMode})... Press Enter to send, Shift+Enter for new line.`}
            className="w-full bg-transparent text-[#E5E5E5] placeholder-[#555555] text-xs sm:text-sm focus:outline-none resize-none px-2 py-1 max-h-36 leading-relaxed"
          />

          <button
            id="send-reflection-btn"
            onClick={handleSend}
            disabled={!inputText.trim() || isGenerating}
            className="px-4 py-2 bg-[#C5A059] hover:bg-[#D4AF37] disabled:opacity-40 text-[#0D0D0D] rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-[0_0_15px_rgba(197,160,89,0.2)] border border-[#C5A059]"
          >
            {isGenerating ? (
              <RefreshCw className="w-4 h-4 animate-spin text-[#0D0D0D]" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5 text-[#0D0D0D]" />
                <span className="hidden sm:inline">Send</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between text-[10px] text-[#666666] px-1">
          <span>Private, encrypted session isolated to your Google Account</span>
          <span className="hidden sm:inline">Press Enter to Send &bull; Shift+Enter for new line</span>
        </div>
      </div>
    </main>
  );
};
