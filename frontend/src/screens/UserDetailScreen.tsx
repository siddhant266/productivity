// UserDetail Screen
// Shows and edits a single user's productivity entry for a date.
// Includes: hours, remarks, and a Notion-style task table.

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, Entry, Task, TaskStatus } from '../types';
import { useAppStore } from '../store/appStore';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'UserDetail'>;
  route: RouteProp<RootStackParamList, 'UserDetail'>;
};

// ─── Status display config ────────────────────────────────────────────────────

const STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  DONE: '✓  Done',
};

const STATUS_BG: Record<TaskStatus, string> = {
  NOT_STARTED: '#111',
  IN_PROGRESS: '#1a0a00',
  DONE: '#001a00',
};

const STATUS_FG: Record<TaskStatus, string> = {
  NOT_STARTED: '#444',
  IN_PROGRESS: '#cc6600',
  DONE: '#3a9c3a',
};

const STATUS_CYCLE: Record<TaskStatus, TaskStatus> = {
  NOT_STARTED: 'IN_PROGRESS',
  IN_PROGRESS: 'DONE',
  DONE: 'NOT_STARTED',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatShortDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// ─── Component ────────────────────────────────────────────────────────────────

export default function UserDetailScreen({ route }: Props) {
  const { date, userId, userName } = route.params;
  const {
    currentEntries,
    fetchEntriesByDate,
    createOrUpdateEntry,
    createTask,
    updateTask,
    deleteTask,
    isLoading,
    error,
    setError,
  } = useAppStore();

  // Form state
  const [hours, setHours] = useState('0');
  const [remark, setRemark] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Edit-task modal state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState('');

  // ── Data loading ────────────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    console.log(`👤 UserDetail: loading entries for ${userName} on ${date}`);
    await fetchEntriesByDate(date);
  }, [date]);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Sync local form fields from store ──────────────────────────────────────

  const currentEntry = currentEntries.find(
    (e) => e.userId === userId && e.date === date
  );

  useEffect(() => {
    if (currentEntry) {
      console.log(`📊 Syncing form: hours=${currentEntry.hours}`);
      setHours(String(currentEntry.hours));
      setRemark(currentEntry.remark);
    }
  }, [currentEntry?.id]);

  // Show API errors inline
  useEffect(() => {
    if (error) {
      Alert.alert('Error', error, [{ text: 'OK', onPress: () => setError(null) }]);
    }
  }, [error]);

  // ── Entry save ──────────────────────────────────────────────────────────────

  const handleSaveEntry = async () => {
    const h = parseFloat(hours);
    if (isNaN(h) || h < 0 || h > 24) {
      Alert.alert('Invalid Input', 'Hours must be a number between 0 and 24.');
      return;
    }
    console.log(`💾 Saving entry userId=${userId} date=${date} hours=${h}`);
    setIsSaving(true);
    const saved = await createOrUpdateEntry(date, userId, h, remark);
    setIsSaving(false);
    if (saved) {
      Alert.alert('Saved', 'Your entry has been saved.');
    }
  };

  // ── Tasks ───────────────────────────────────────────────────────────────────

  /** Ensure an entry exists before adding a task, then add the task. */
  const handleAddTask = async () => {
    const title = newTaskTitle.trim();
    if (!title) return;

    // If no entry yet, create one silently
    let entry = currentEntry;
    if (!entry) {
      console.log('📝 No entry yet — creating one before adding task');
      const created = await createOrUpdateEntry(date, userId, parseFloat(hours) || 0, remark);
      if (!created) return;
      entry = created;
    }

    // Re-read from store after potential creation
    const latestEntry = currentEntries.find((e) => e.userId === userId && e.date === date) ?? entry;
    console.log(`➕ Adding task to entryId=${latestEntry.id}: "${title}"`);
    await createTask(latestEntry.id, title);
    setNewTaskTitle('');
  };

  /** Cycle status: NOT_STARTED → IN_PROGRESS → DONE → NOT_STARTED */
  const handleCycleStatus = async (task: Task) => {
    const next = STATUS_CYCLE[task.status];
    console.log(`🔄 ${task.id}: ${task.status} → ${next}`);
    await updateTask(task.id, { status: next });
  };

  /** Save edited task title */
  const handleEditSave = async () => {
    if (!editingTask) return;
    const title = editTitle.trim();
    if (!title) {
      Alert.alert('Invalid', 'Task title cannot be empty.');
      return;
    }
    await updateTask(editingTask.id, { title });
    setEditingTask(null);
  };

  /** Confirm and delete a task */
  const handleDeleteTask = (task: Task) => {
    Alert.alert('Delete Task', `Delete "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const entry = currentEntries.find((e) => e.userId === userId && e.date === date);
          if (entry) await deleteTask(task.id, entry.id);
        },
      },
    ]);
  };

  // ─── Derived ────────────────────────────────────────────────────────────────

  const tasks = currentEntry?.tasks ?? [];
  const doneTasks = tasks.filter((t) => t.status === 'DONE').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const isUser1 = userName === 'User1';

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── User / Date header ────────────────────────────────────────── */}
        <View style={styles.pageHeader}>
          <View style={[styles.userPill, isUser1 ? styles.pillRed : styles.pillGray]}>
            <Text style={[styles.pillText, isUser1 ? styles.pillTextRed : styles.pillTextGray]}>
              {isUser1 ? 'U1' : 'U2'}
            </Text>
          </View>
          <View style={styles.pageHeaderText}>
            <Text style={styles.pageUserName}>{userName}</Text>
            <Text style={styles.pageDate}>{formatShortDate(date)}</Text>
          </View>
          {isLoading && (
            <ActivityIndicator color="#8B0000" size="small" style={{ marginLeft: 'auto' }} />
          )}
        </View>

        {/* ── Productivity section ─────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PRODUCTIVITY</Text>

          {/* Hours row */}
          <View style={styles.hoursRow}>
            <View style={styles.hoursBlock}>
              <Text style={styles.fieldLabel}>HOURS</Text>
              <TextInput
                style={styles.hoursInput}
                value={hours}
                onChangeText={setHours}
                keyboardType="decimal-pad"
                placeholderTextColor="#222"
                selectionColor="#8B0000"
                maxLength={5}
              />
            </View>

            {/* Visual hours bar */}
            <View style={styles.hoursBarContainer}>
              <Text style={styles.fieldLabel}>OF 24H</Text>
              <View style={styles.hoursBarBg}>
                <View
                  style={[
                    styles.hoursBarFill,
                    {
                      width: `${Math.min((parseFloat(hours) || 0) / 24, 1) * 100}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.hoursBarPct}>
                {Math.round(((parseFloat(hours) || 0) / 24) * 100)}%
              </Text>
            </View>
          </View>

          {/* Remark */}
          <Text style={[styles.fieldLabel, { marginBottom: 8 }]}>REMARKS</Text>
          <TextInput
            style={styles.remarkInput}
            value={remark}
            onChangeText={setRemark}
            placeholder="Add a remark or note…"
            placeholderTextColor="#222"
            multiline
            numberOfLines={3}
            selectionColor="#8B0000"
            textAlignVertical="top"
          />

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, isSaving && styles.saveBtnBusy]}
            onPress={handleSaveEntry}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveBtnLabel}>SAVE ENTRY</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Tasks section ────────────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionLabel}>TASKS</Text>
            {tasks.length > 0 && (
              <Text style={styles.taskCount}>
                {doneTasks}/{tasks.length}
              </Text>
            )}
          </View>

          {/* Add task row */}
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              placeholder="New task…"
              placeholderTextColor="#222"
              selectionColor="#8B0000"
              onSubmitEditing={handleAddTask}
              returnKeyType="done"
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={[
                styles.addBtn,
                !newTaskTitle.trim() && styles.addBtnDisabled,
              ]}
              onPress={handleAddTask}
              disabled={!newTaskTitle.trim()}
              activeOpacity={0.7}
            >
              <Text style={styles.addBtnLabel}>+</Text>
            </TouchableOpacity>
          </View>

          {/* Table header */}
          {tasks.length > 0 && (
            <View style={styles.tableHead}>
              <Text style={[styles.tableHeadCell, { flex: 1 }]}>TITLE</Text>
              <Text style={[styles.tableHeadCell, { width: 96 }]}>STATUS</Text>
              <Text style={[styles.tableHeadCell, { width: 28 }]}> </Text>
            </View>
          )}

          {/* Task rows */}
          {tasks.map((task) => (
            <View key={task.id} style={styles.taskRow}>
              {/* Title — tap to open edit modal */}
              <TouchableOpacity
                style={styles.taskTitleCell}
                onPress={() => {
                  setEditingTask(task);
                  setEditTitle(task.title);
                }}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.taskTitle,
                    task.status === 'DONE' && styles.taskTitleDone,
                  ]}
                  numberOfLines={2}
                >
                  {task.title}
                </Text>
                <Text style={styles.taskCreatedAt}>
                  {formatTime(task.createdAt)}
                </Text>
              </TouchableOpacity>

              {/* Status badge — tap to cycle */}
              <TouchableOpacity
                style={[
                  styles.statusBadge,
                  { backgroundColor: STATUS_BG[task.status] },
                ]}
                onPress={() => handleCycleStatus(task)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusLabel,
                    { color: STATUS_FG[task.status] },
                  ]}
                  numberOfLines={1}
                >
                  {STATUS_LABELS[task.status]}
                </Text>
              </TouchableOpacity>

              {/* Delete */}
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDeleteTask(task)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.deleteBtnLabel}>×</Text>
              </TouchableOpacity>
            </View>
          ))}

          {/* Empty state */}
          {tasks.length === 0 && !isLoading && (
            <View style={styles.tasksEmpty}>
              <Text style={styles.tasksEmptyText}>No tasks yet</Text>
            </View>
          )}
        </View>

        {/* ── Quick stats ──────────────────────────────────────────────── */}
        {tasks.length > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{doneTasks}</Text>
              <Text style={styles.statLabel}>DONE</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{inProgressTasks}</Text>
              <Text style={styles.statLabel}>IN PROGRESS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {tasks.length - doneTasks - inProgressTasks}
              </Text>
              <Text style={styles.statLabel}>NOT STARTED</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── Edit task modal ───────────────────────────────────────────── */}
      <Modal
        visible={!!editingTask}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingTask(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>EDIT TASK</Text>
            <TextInput
              style={styles.modalInput}
              value={editTitle}
              onChangeText={setEditTitle}
              selectionColor="#8B0000"
              autoFocus
              onSubmitEditing={handleEditSave}
              returnKeyType="done"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingTask(null)}
              >
                <Text style={styles.modalCancelLabel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleEditSave}
              >
                <Text style={styles.modalSaveLabel}>SAVE</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#000',
  },
  container: { flex: 1 },
  content: { paddingBottom: 60 },

  // Page header
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#0d0d0d',
    gap: 14,
  },
  userPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillRed: { backgroundColor: '#1a0000' },
  pillGray: { backgroundColor: '#111' },
  pillText: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  pillTextRed: { color: '#8B0000' },
  pillTextGray: { color: '#444' },
  pageHeaderText: { flex: 1 },
  pageUserName: {
    color: '#ddd',
    fontSize: 18,
    fontWeight: '200',
    letterSpacing: 2,
  },
  pageDate: {
    color: '#444',
    fontSize: 11,
    letterSpacing: 1,
    marginTop: 3,
  },

  // Section
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#0a0a0a',
  },
  sectionLabel: {
    color: '#333',
    fontSize: 9,
    letterSpacing: 4,
    fontWeight: '600',
    marginBottom: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  taskCount: {
    color: '#333',
    fontSize: 11,
    letterSpacing: 2,
  },

  // Hours
  hoursRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 20,
    alignItems: 'flex-end',
  },
  hoursBlock: {},
  hoursInput: {
    backgroundColor: '#0d0d0d',
    color: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 28,
    fontWeight: '100',
    width: 90,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#1a1a1a',
    letterSpacing: 2,
  },
  hoursBarContainer: {
    flex: 1,
    paddingBottom: 2,
  },
  hoursBarBg: {
    height: 4,
    backgroundColor: '#111',
    borderRadius: 2,
    marginVertical: 8,
    overflow: 'hidden',
  },
  hoursBarFill: {
    height: '100%',
    backgroundColor: '#8B0000',
    borderRadius: 2,
  },
  hoursBarPct: {
    color: '#444',
    fontSize: 11,
    letterSpacing: 1,
  },

  // Remark
  fieldLabel: {
    color: '#333',
    fontSize: 9,
    letterSpacing: 3,
    marginBottom: 8,
  },
  remarkInput: {
    backgroundColor: '#0d0d0d',
    color: '#bbb',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontWeight: '300',
    minHeight: 80,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    lineHeight: 20,
  },

  // Save button
  saveBtn: {
    backgroundColor: '#8B0000',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnBusy: { opacity: 0.6 },
  saveBtnLabel: {
    color: '#fff',
    fontSize: 11,
    letterSpacing: 3,
    fontWeight: '600',
  },

  // Add task row
  addRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  addInput: {
    flex: 1,
    backgroundColor: '#0d0d0d',
    color: '#bbb',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontWeight: '300',
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  addBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#1a0000',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#3a0000',
  },
  addBtnDisabled: { opacity: 0.3 },
  addBtnLabel: {
    color: '#8B0000',
    fontSize: 22,
    fontWeight: '200',
    lineHeight: 28,
  },

  // Task table
  tableHead: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
    marginBottom: 2,
  },
  tableHeadCell: {
    color: '#2a2a2a',
    fontSize: 8,
    letterSpacing: 2,
    fontWeight: '700',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#0a0a0a',
    gap: 8,
  },
  taskTitleCell: { flex: 1 },
  taskTitle: {
    color: '#aaa',
    fontSize: 14,
    fontWeight: '300',
    lineHeight: 20,
  },
  taskTitleDone: {
    color: '#2a2a2a',
    textDecorationLine: 'line-through',
  },
  taskCreatedAt: {
    color: '#222',
    fontSize: 9,
    marginTop: 2,
    letterSpacing: 0.5,
  },

  statusBadge: {
    width: 96,
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRadius: 4,
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  deleteBtn: {
    width: 28,
    alignItems: 'center',
  },
  deleteBtnLabel: {
    color: '#2a2a2a',
    fontSize: 20,
    fontWeight: '200',
    lineHeight: 24,
  },

  tasksEmpty: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  tasksEmptyText: {
    color: '#1e1e1e',
    fontSize: 12,
    letterSpacing: 3,
  },

  // Stats footer
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    paddingTop: 16,
  },
  statItem: { alignItems: 'center', gap: 6 },
  statValue: {
    color: '#888',
    fontSize: 22,
    fontWeight: '200',
    letterSpacing: 1,
  },
  statLabel: {
    color: '#2a2a2a',
    fontSize: 8,
    letterSpacing: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#0d0d0d',
    alignSelf: 'center',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#0d0d0d',
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  modalTitle: {
    color: '#333',
    fontSize: 9,
    letterSpacing: 4,
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#000',
    color: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    fontWeight: '300',
    borderWidth: 1,
    borderColor: '#1f1f1f',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  modalCancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    alignItems: 'center',
  },
  modalCancelLabel: {
    color: '#444',
    fontSize: 12,
    letterSpacing: 2,
  },
  modalSaveBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#8B0000',
    alignItems: 'center',
  },
  modalSaveLabel: {
    color: '#fff',
    fontSize: 12,
    letterSpacing: 3,
    fontWeight: '600',
  },
});
