import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  getDocs,
} from 'firebase/firestore';
import { db } from './firebase';
import { JournalEntry } from '../types';
import { sanitizePayload } from './utils';

/**
 * Real-time subscription to a user's isolated journal entries.
 */
export function subscribeToEntries(
  userId: string,
  callback: (entries: JournalEntry[]) => void,
  onError?: (error: Error) => void
) {
  if (!userId) {
    callback([]);
    return () => {};
  }

  const journalsRef = collection(db, 'users', userId, 'journals');
  const q = query(journalsRef, orderBy('updatedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: JournalEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        entries.push({
          id: docSnap.id,
          userId,
          title: data.title || 'Untitled Reflection',
          summary: data.summary || '',
          mood: data.mood || 'neutral',
          tags: Array.isArray(data.tags) ? data.tags : [],
          createdAt: data.createdAt || Date.now(),
          updatedAt: data.updatedAt || Date.now(),
          messages: Array.isArray(data.messages) ? data.messages : [],
        });
      });
      callback(entries);
    },
    (err) => {
      console.error('Firestore subscription error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Fetch a single snapshot of user's journal entries.
 */
export async function fetchEntries(userId: string): Promise<JournalEntry[]> {
  if (!userId) return [];
  const journalsRef = collection(db, 'users', userId, 'journals');
  const q = query(journalsRef, orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  const entries: JournalEntry[] = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    entries.push({
      id: docSnap.id,
      userId,
      title: data.title || 'Untitled Reflection',
      summary: data.summary || '',
      mood: data.mood || 'neutral',
      tags: Array.isArray(data.tags) ? data.tags : [],
      createdAt: data.createdAt || Date.now(),
      updatedAt: data.updatedAt || Date.now(),
      messages: Array.isArray(data.messages) ? data.messages : [],
    });
  });
  return entries;
}

/**
 * Persist or update a user journal entry with guaranteed payload sanitization.
 * Also logs interaction record to satisfy /users/{userId}/interactions/{interactionId}.
 */
export async function saveEntry(userId: string, entry: JournalEntry): Promise<void> {
  if (!userId) throw new Error('User authentication required to save entries.');

  const entryDocRef = doc(db, 'users', userId, 'journals', entry.id);
  const sanitizedEntry = sanitizePayload({
    ...entry,
    userId,
    updatedAt: Date.now(),
  });

  // 1. Save journal entry document
  await setDoc(entryDocRef, sanitizedEntry, { merge: true });

  // 2. Save isolated interaction record to satisfy production security path /users/{userId}/interactions/{interactionId}
  try {
    const interactionId = `${entry.id}_${Date.now()}`;
    const interactionDocRef = doc(db, 'users', userId, 'interactions', interactionId);
    await setDoc(
      interactionDocRef,
      sanitizePayload({
        entryId: entry.id,
        title: entry.title,
        messageCount: entry.messages.length,
        lastUpdated: Date.now(),
        userId,
      }),
      { merge: true }
    );
  } catch (err) {
    console.warn('Interaction logging note:', err);
  }
}

/**
 * Delete a user's journal entry.
 */
export async function deleteEntry(userId: string, entryId: string): Promise<void> {
  if (!userId || !entryId) return;
  const entryDocRef = doc(db, 'users', userId, 'journals', entryId);
  await deleteDoc(entryDocRef);
}
