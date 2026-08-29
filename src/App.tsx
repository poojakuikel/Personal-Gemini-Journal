import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser, onAuthStateChanged } from './lib/firebase';
import { JournalEntry, JournalMessage, ReflectionMode } from './types';
import {
  subscribeToEntries,
  saveEntry,
  deleteEntry,
} from './lib/journalService';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { Sidebar } from './components/Sidebar';
import { Workspace } from './components/Workspace';

function createBlankEntry(userId: string): JournalEntry {
  return {
    id: `entry_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    userId,
    title: 'New Reflection',
    summary: '',
    mood: 'calm',
    tags: ['Reflection'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [activeEntry, setActiveEntry] = useState<JournalEntry | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Auth State Observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (!currentUser) {
        setEntries([]);
        setActiveEntry(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Real-time Firestore entries subscription for authenticated user
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToEntries(
      user.uid,
      (fetchedEntries) => {
        setEntries(fetchedEntries);
        // If no active entry is selected, pick the first or create a blank one
        setActiveEntry((prev) => {
          if (!prev) {
            if (fetchedEntries.length > 0) {
              return fetchedEntries[0];
            } else {
              return createBlankEntry(user.uid);
            }
          }
          // If active entry is in fetched entries, keep it in sync unless currently being edited
          const matched = fetchedEntries.find((e) => e.id === prev.id);
          return matched || prev;
        });
      },
      (err) => {
        console.error('Subscription error:', err);
        setErrorMessage('Failed to connect to Firestore database.');
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Handle Google Sign-In
  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error('Sign-In failed:', err);
      setAuthError(err?.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Sign-Out
  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err: any) {
      console.error('Sign-Out error:', err);
    }
  };

  // Create a new blank reflection
  const handleNewEntry = () => {
    if (!user) return;
    const fresh = createBlankEntry(user.uid);
    setActiveEntry(fresh);
    setIsSidebarOpen(false);
    // Optionally persist blank template
    saveEntry(user.uid, fresh).catch((e) => console.warn('Init entry save notice:', e));
  };

  // Select an entry from sidebar
  const handleSelectEntry = (entry: JournalEntry) => {
    setActiveEntry(entry);
    setErrorMessage(null);
  };

  // Delete an entry
  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;
    try {
      await deleteEntry(user.uid, entryId);
      if (activeEntry?.id === entryId) {
        const remaining = entries.filter((e) => e.id !== entryId);
        if (remaining.length > 0) {
          setActiveEntry(remaining[0]);
        } else {
          setActiveEntry(createBlankEntry(user.uid));
        }
      }
    } catch (err: any) {
      console.error('Delete error:', err);
      setErrorMessage('Could not delete reflection from Firestore.');
    }
  };

  // Update entry meta (title, mood, tags) with debounce save
  const handleUpdateEntry = useCallback(
    (updated: JournalEntry) => {
      setActiveEntry(updated);
      if (!user) return;

      setSaveStatus('saving');
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await saveEntry(user.uid, updated);
          setSaveStatus('saved');
          setErrorMessage(null);
        } catch (err: any) {
          console.error('Auto-save error:', err);
          setSaveStatus('error');
          setErrorMessage('Could not save updates to Firestore. Click retry.');
        }
      }, 500);
    },
    [user]
  );

  // Send a prompt to Gemini and persist full multi-turn conversation
  const handleSendPrompt = async (promptText: string, mode: ReflectionMode) => {
    if (!user || !activeEntry) return;

    const userMessage: JournalMessage = {
      id: `msg_${Date.now()}_user`,
      role: 'user',
      content: promptText,
      timestamp: Date.now(),
      mode,
    };

    // 1. Immediately update UI and save user turn
    const entryWithUserMsg: JournalEntry = {
      ...activeEntry,
      title:
        activeEntry.title === 'New Reflection'
          ? promptText.slice(0, 30) + '...'
          : activeEntry.title,
      messages: [...activeEntry.messages, userMessage],
      updatedAt: Date.now(),
    };

    setActiveEntry(entryWithUserMsg);
    setIsGenerating(true);
    setSaveStatus('saving');
    setErrorMessage(null);

    try {
      // First save user's prompt to Firestore to guarantee persistence
      await saveEntry(user.uid, entryWithUserMsg);

      // 2. Call backend Express Gemini API
      const response = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          history: activeEntry.messages,
          mode,
          title: entryWithUserMsg.title,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      const modelReplyText = data.reply || 'No response generated.';

      const modelMessage: JournalMessage = {
        id: `msg_${Date.now()}_model`,
        role: 'model',
        content: modelReplyText,
        timestamp: Date.now(),
        mode,
      };

      // 3. Final entry with both turns
      const finalEntry: JournalEntry = {
        ...entryWithUserMsg,
        messages: [...entryWithUserMsg.messages, modelMessage],
        updatedAt: Date.now(),
      };

      setActiveEntry(finalEntry);
      // Guaranteed Transaction Verification: persist model turn
      await saveEntry(user.uid, finalEntry);
      setSaveStatus('saved');
    } catch (err: any) {
      console.error('Gemini interaction error:', err);
      setSaveStatus('error');
      setErrorMessage(
        err?.message || 'Error communicating with Gemini or saving to Firestore.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate AI Title & Summary
  const handleGenerateSummary = async () => {
    if (!user || !activeEntry || activeEntry.messages.length === 0) return;

    setIsGenerating(true);
    setSaveStatus('saving');
    try {
      const fullText = activeEntry.messages
        .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
        .join('\n\n');

      const response = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: fullText }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate summary.');
      }

      const summaryData = await response.json();
      const updated: JournalEntry = {
        ...activeEntry,
        title: summaryData.title || activeEntry.title,
        summary: summaryData.summary || activeEntry.summary,
        tags: Array.from(
          new Set([...activeEntry.tags, ...(summaryData.tags || [])])
        ),
        updatedAt: Date.now(),
      };

      setActiveEntry(updated);
      await saveEntry(user.uid, updated);
      setSaveStatus('saved');
    } catch (err: any) {
      console.error('Summary generation error:', err);
      setSaveStatus('error');
      setErrorMessage('Could not generate AI summary.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Retry save
  const handleRetrySave = async () => {
    if (!user || !activeEntry) return;
    setSaveStatus('saving');
    setErrorMessage(null);
    try {
      await saveEntry(user.uid, activeEntry);
      setSaveStatus('saved');
    } catch (err: any) {
      console.error('Retry save failed:', err);
      setSaveStatus('error');
      setErrorMessage('Retry failed: Database write error.');
    }
  };

  // Initial Auth Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex flex-col items-center justify-center text-[#E5E5E5] space-y-4 font-sans">
        <div className="w-10 h-10 border-2 border-[#C5A059] border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(197,160,89,0.3)]" />
        <p className="text-xs text-[#C5A059] font-medium tracking-widest uppercase font-cinzel">
          Illuminating ReflectAI...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#E5E5E5] flex flex-col antialiased selection:bg-[#C5A059]/30 selection:text-[#E8D8A6] font-sans">
      {/* Navigation Header */}
      <Navbar
        user={user}
        onSignOut={handleSignOut}
        onNewEntry={handleNewEntry}
        isSaving={saveStatus === 'saving'}
      />

      {/* Main Content Area: Landing or Authenticated Workspace */}
      {!user ? (
        <LandingPage
          onSignIn={handleSignIn}
          isLoading={authLoading}
          errorMessage={authError}
        />
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {/* Past Entries Drawer / Sidebar */}
          <Sidebar
            entries={entries}
            activeEntryId={activeEntry?.id || null}
            onSelectEntry={handleSelectEntry}
            onDeleteEntry={handleDeleteEntry}
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />

          {/* Active Workspace / Conversation */}
          {activeEntry ? (
            <Workspace
              entry={activeEntry}
              onUpdateEntry={handleUpdateEntry}
              onSendPrompt={handleSendPrompt}
              onGenerateSummary={handleGenerateSummary}
              isGenerating={isGenerating}
              saveStatus={saveStatus}
              errorMessage={errorMessage}
              onRetrySave={handleRetrySave}
              onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-[#666666] text-sm font-serif-display">
              Select or create a reflection to get started.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
