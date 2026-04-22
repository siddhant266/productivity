// Zustand global state store
// Central source of truth for users, calendar data, entries, and tasks.

import { create } from 'zustand';
import { api } from '../api/client';
import { AppState, Entry, Task, TaskStatus } from '../types';

export const useAppStore = create<AppState>((set, get) => ({
  users: [],
  calendarData: {},
  currentEntries: [],
  isLoading: false,
  error: null,

  setError: (error) => {
    if (error) console.log('🔴 Store error set:', error);
    set({ error });
  },

  // ── Users ──────────────────────────────────────────────────────────────────

  fetchUsers: async () => {
    try {
      console.log('📋 Store: fetchUsers');
      set({ isLoading: true, error: null });
      const response = await api.getUsers();
      const users = response.data.data;
      console.log(`✅ Store: ${users.length} users loaded`);
      set({ users, isLoading: false });
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message ?? 'Failed to fetch users';
      console.error('❌ Store fetchUsers:', msg);
      set({ error: msg, isLoading: false });
    }
  },

  // ── Calendar ───────────────────────────────────────────────────────────────

  fetchCalendarData: async (month: string) => {
    try {
      console.log(`📆 Store: fetchCalendarData month=${month}`);
      const response = await api.getCalendarData(month);
      const calendarData = response.data.data;
      console.log(`✅ Store: calendar loaded — ${Object.keys(calendarData).length} dates with data`);
      set({ calendarData });
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message;
      console.error('❌ Store fetchCalendarData:', msg);
      // Don't set global error for calendar fetch failures — non-critical
    }
  },

  // ── Entries ────────────────────────────────────────────────────────────────

  fetchEntriesByDate: async (date: string) => {
    try {
      console.log(`📅 Store: fetchEntriesByDate date=${date}`);
      set({ isLoading: true, error: null });
      const response = await api.getEntriesByDate(date);
      const currentEntries: Entry[] = response.data.data;
      console.log(`✅ Store: ${currentEntries.length} entries loaded for ${date}`);
      set({ currentEntries, isLoading: false });
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message;
      console.error('❌ Store fetchEntriesByDate:', msg);
      set({ error: msg, isLoading: false });
    }
  },

  createOrUpdateEntry: async (date, userId, hours, remark) => {
    try {
      console.log(`💾 Store: createOrUpdateEntry userId=${userId} date=${date} hours=${hours}`);
      set({ isLoading: true, error: null });
      const response = await api.createEntry({ date, userId, hours, remark });
      const updatedEntry: Entry = response.data.data;
      console.log(`✅ Store: entry saved id=${updatedEntry.id}`);

      // Merge into currentEntries
      set((state) => {
        const entries = [...state.currentEntries];
        const idx = entries.findIndex(
          (e) => e.userId === userId && e.date === date
        );
        if (idx >= 0) {
          entries[idx] = updatedEntry;
        } else {
          entries.push(updatedEntry);
        }
        return { currentEntries: entries, isLoading: false };
      });

      return updatedEntry;
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message;
      console.error('❌ Store createOrUpdateEntry:', msg);
      set({ error: msg, isLoading: false });
      return null;
    }
  },

  // ── Tasks ──────────────────────────────────────────────────────────────────

  createTask: async (entryId: number, title: string) => {
    try {
      console.log(`➕ Store: createTask entryId=${entryId} title="${title}"`);
      const response = await api.createTask({ entryId, title });
      const newTask: Task = response.data.data;
      console.log(`✅ Store: task created id=${newTask.id}`);

      // Append task to its entry
      set((state) => ({
        currentEntries: state.currentEntries.map((entry) =>
          entry.id === entryId
            ? { ...entry, tasks: [...entry.tasks, newTask] }
            : entry
        ),
      }));

      return newTask;
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message;
      console.error('❌ Store createTask:', msg);
      set({ error: msg });
      return null;
    }
  },

  updateTask: async (taskId: number, updates: { title?: string; status?: TaskStatus }) => {
    try {
      console.log(`✏️  Store: updateTask id=${taskId}`, updates);
      const response = await api.updateTask(taskId, updates);
      const updatedTask: Task = response.data.data;
      console.log(`✅ Store: task updated id=${updatedTask.id} status=${updatedTask.status}`);

      // Replace task in the right entry
      set((state) => ({
        currentEntries: state.currentEntries.map((entry) => ({
          ...entry,
          tasks: entry.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
        })),
      }));

      return updatedTask;
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message;
      console.error('❌ Store updateTask:', msg);
      set({ error: msg });
      return null;
    }
  },

  deleteTask: async (taskId: number, entryId: number) => {
    try {
      console.log(`🗑️  Store: deleteTask id=${taskId} entryId=${entryId}`);
      await api.deleteTask(taskId);
      console.log(`✅ Store: task ${taskId} deleted`);

      // Remove task from its entry
      set((state) => ({
        currentEntries: state.currentEntries.map((entry) =>
          entry.id === entryId
            ? { ...entry, tasks: entry.tasks.filter((t) => t.id !== taskId) }
            : entry
        ),
      }));
    } catch (err: any) {
      const msg = err.response?.data?.error?.message ?? err.message;
      console.error('❌ Store deleteTask:', msg);
      set({ error: msg });
    }
  },
}));
