import React, { useState } from 'react';
import {
  Search,
  BookOpen,
  Calendar,
  Trash2,
  Tag,
  Smile,
  X,
  ChevronRight,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { JournalEntry } from '../types';
import { formatDate, formatRelative } from '../lib/utils';

interface SidebarProps {
  entries: JournalEntry[];
  activeEntryId: string | null;
  onSelectEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  entries,
  activeEntryId,
  onSelectEntry,
  onDeleteEntry,
  isOpen,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);

  // Extract all unique tags
  const allTags = Array.from(
    new Set(entries.flatMap((e) => e.tags || []).filter(Boolean))
  );

  // Filtered entries
  const filteredEntries = entries.filter((entry) => {
    const matchesSearch =
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.summary && entry.summary.toLowerCase().includes(searchQuery.toLowerCase())) ||
      entry.messages.some((m) =>
        m.content.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesTag = selectedTag ? entry.tags?.includes(selectedTag) : true;

    return matchesSearch && matchesTag;
  });

  const getMoodEmoji = (mood?: string) => {
    switch (mood) {
      case 'calm':
        return '🌿';
      case 'energized':
        return '🚀';
      case 'creative':
        return '💡';
      case 'overwhelmed':
        return '🌧️';
      case 'grateful':
        return '🙏';
      case 'focused':
        return '🎯';
      default:
        return '📝';
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-xs"
        />
      )}

      <aside
        id="journal-sidebar"
        className={`fixed lg:static top-[61px] bottom-0 left-0 z-30 w-80 bg-[#0D0D0D] border-r border-[#262626] flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Header & Search */}
        <div className="p-4 border-b border-[#262626] space-y-3 bg-[#111111]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#E8D8A6] text-sm font-semibold font-serif-display">
              <BookOpen className="w-4 h-4 text-[#C5A059]" />
              <span>Past Reflections ({entries.length})</span>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden text-[#888888] hover:text-[#E5E5E5] p-1 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="search-entries-input"
              type="text"
              placeholder="Search reflections & notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#141414] border border-[#262626] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#E5E5E5] placeholder-[#666666] focus:outline-none focus:border-[#C5A059] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#E5E5E5] text-xs"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Tags quick filter */}
          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto py-1">
              <button
                onClick={() => setSelectedTag(null)}
                className={`text-[11px] px-2 py-0.5 rounded-full transition-colors ${
                  selectedTag === null
                    ? 'bg-[#C5A059]/20 text-[#E8D8A6] border border-[#C5A059]/40 font-medium'
                    : 'bg-[#1A1A1A] text-[#888888] hover:text-[#E5E5E5] border border-[#262626]'
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`text-[11px] px-2 py-0.5 rounded-full transition-colors flex items-center gap-1 ${
                    selectedTag === tag
                      ? 'bg-[#C5A059]/20 text-[#E8D8A6] border border-[#C5A059]/40 font-medium'
                      : 'bg-[#1A1A1A] text-[#888888] hover:text-[#E5E5E5] border border-[#262626]'
                  }`}
                >
                  <span>#{tag}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 divide-y divide-[#1F1F1F]">
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <Sparkles className="w-6 h-6 text-[#444444] mx-auto" />
              <p className="text-xs font-medium text-[#888888]">No reflections found</p>
              <p className="text-[11px] text-[#555555]">
                {searchQuery || selectedTag
                  ? 'Try clearing your filters'
                  : 'Start a new reflection in the workspace'}
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isActive = entry.id === activeEntryId;
              return (
                <div
                  key={entry.id}
                  id={`entry-item-${entry.id}`}
                  onClick={() => {
                    onSelectEntry(entry);
                    if (window.innerWidth < 1024) onClose();
                  }}
                  className={`group relative p-3 rounded-xl cursor-pointer transition-all ${
                    isActive
                      ? 'bg-[#1A1A1A] border border-[#C5A059]/40 text-[#FFFFFF] shadow-[0_0_12px_rgba(197,160,89,0.1)]'
                      : 'hover:bg-[#141414] text-[#A3A3A3] border border-transparent hover:border-[#262626]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <span className="text-sm shrink-0">{getMoodEmoji(entry.mood)}</span>
                      <h4 className={`text-xs font-semibold truncate ${isActive ? 'text-[#E8D8A6]' : 'text-[#E5E5E5]'}`}>
                        {entry.title || 'Untitled Reflection'}
                      </h4>
                    </div>

                    <button
                      title="Delete Reflection"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEntryToDelete(entry.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-[#777777] hover:text-rose-400 rounded transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {entry.summary ? (
                    <p className="text-[11px] text-[#888888] line-clamp-2 mt-1 leading-snug">
                      {entry.summary}
                    </p>
                  ) : entry.messages.length > 0 ? (
                    <p className="text-[11px] text-[#888888] line-clamp-2 mt-1 leading-snug">
                      {entry.messages[0].content}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between text-[10px] text-[#666666] mt-2 pt-1 border-t border-[#1F1F1F]">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatRelative(entry.updatedAt)}
                    </span>

                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      {entry.messages.length} turns
                    </span>
                  </div>

                  {entry.tags && entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {entry.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="text-[9px] px-1.5 py-0.2 bg-[#111111] text-[#A3A3A3] rounded border border-[#262626]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        {entryToDelete && (
          <div className="p-3 bg-[#1E1212] border-t border-rose-800 text-xs space-y-2">
            <p className="text-rose-200 font-medium">Delete this reflection permanently?</p>
            <div className="flex items-center gap-2 justify-end">
              <button
                onClick={() => setEntryToDelete(null)}
                className="px-2 py-1 rounded bg-[#1A1A1A] text-[#CCCCCC] hover:bg-[#262626] text-xs border border-[#333333]"
              >
                Cancel
              </button>
              <button
                id="confirm-delete-entry-btn"
                onClick={() => {
                  onDeleteEntry(entryToDelete);
                  setEntryToDelete(null);
                }}
                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs shadow-xs"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
