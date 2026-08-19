import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const STORAGE_KEY = 'stusk-comply-state-v1';
const DEFAULT_SUBJECTS = [
  { id: 'math', name: 'Mathematics', target: 12, completed: 0, score: 0 },
  { id: 'science', name: 'Science', target: 10, completed: 0, score: 0 },
  { id: 'english', name: 'English', target: 8, completed: 0, score: 0 },
];
const DEFAULT_TASKS = [
  { id: 'task-1', title: 'Revise one chapter', done: false },
  { id: 'task-2', title: 'Solve practice questions', done: false },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const percent = (value, total) => (total === 0 ? 0 : Math.min(100, Math.round((value / total) * 100)));

const performanceLabel = (completion, score) => {
  const average = Math.round((completion + score) / 2);
  if (average >= 85) return { label: 'Excellent', color: '#0f8a5f', advice: 'Keep the pace and attempt harder questions.' };
  if (average >= 60) return { label: 'Good', color: '#2563eb', advice: 'You are progressing well. Review weak topics daily.' };
  if (average >= 35) return { label: 'Needs focus', color: '#f59e0b', advice: 'Reduce today’s target and complete it without skipping.' };
  return { label: 'At risk', color: '#dc2626', advice: 'Start with a short session now and mark one task done.' };
};

export default function App() {
  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [tasks, setTasks] = useState(DEFAULT_TASKS);
  const [newTask, setNewTask] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newTarget, setNewTarget] = useState('');

  useEffect(() => {
    const load = async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        setSubjects(saved.subjects ?? DEFAULT_SUBJECTS);
        setTasks(saved.tasks ?? DEFAULT_TASKS);
      }
    };
    load();
    registerDailyReminder();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ subjects, tasks }));
  }, [subjects, tasks]);

  const completedTasks = tasks.filter((task) => task.done).length;
  const totalTargets = subjects.reduce((sum, subject) => sum + subject.target, 0);
  const completedTargets = subjects.reduce((sum, subject) => sum + subject.completed, 0);
  const completion = percent(completedTargets, totalTargets);
  const averageScore = subjects.length
    ? Math.round(subjects.reduce((sum, subject) => sum + subject.score, 0) / subjects.length)
    : 0;
  const performance = performanceLabel(completion, averageScore);

  const sortedSubjects = useMemo(
    () => [...subjects].sort((a, b) => percent(a.completed, a.target) - percent(b.completed, b.target)),
    [subjects],
  );

  const addTask = () => {
    const title = newTask.trim();
    if (!title) return;
    setTasks((current) => [{ id: Date.now().toString(), title, done: false }, ...current]);
    setNewTask('');
  };

  const addSubject = () => {
    const name = newSubject.trim();
    const target = Number.parseInt(newTarget, 10);
    if (!name || !target || target < 1) {
      Alert.alert('Add a valid subject', 'Enter a subject name and a target greater than zero.');
      return;
    }
    setSubjects((current) => [{ id: Date.now().toString(), name, target, completed: 0, score: 0 }, ...current]);
    setNewSubject('');
    setNewTarget('');
  };

  const updateSubject = (id, changes) => {
    setSubjects((current) => current.map((subject) => (subject.id === id ? { ...subject, ...changes } : subject)));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Text style={styles.appName}>stusk comply</Text>
            <Text style={styles.tagline}>Study target manager with performance tracking and daily reminders.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Today’s performance</Text>
            <Text style={[styles.performance, { color: performance.color }]}>{performance.label}</Text>
            <Text style={styles.metric}>{completion}% syllabus completion • {averageScore}% average score</Text>
            <Text style={styles.advice}>{performance.advice}</Text>
            <Text style={styles.metric}>{completedTasks}/{tasks.length} daily tasks completed</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Add today’s task</Text>
            <View style={styles.row}>
              <TextInput
                placeholder="Example: Finish chemistry notes"
                style={styles.input}
                value={newTask}
                onChangeText={setNewTask}
              />
              <Pressable style={styles.primaryButton} onPress={addTask}>
                <Text style={styles.buttonText}>Add</Text>
              </Pressable>
            </View>
            {tasks.map((task) => (
              <Pressable
                key={task.id}
                style={[styles.task, task.done && styles.taskDone]}
                onPress={() => setTasks((current) => current.map((item) => (item.id === task.id ? { ...item, done: !item.done } : item)))}
              >
                <Text style={[styles.taskText, task.done && styles.doneText]}>{task.done ? '✓' : '○'} {task.title}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Add subject target</Text>
            <TextInput placeholder="Subject name" style={styles.input} value={newSubject} onChangeText={setNewSubject} />
            <TextInput
              placeholder="Target units/chapters"
              keyboardType="number-pad"
              style={styles.input}
              value={newTarget}
              onChangeText={setNewTarget}
            />
            <Pressable style={styles.fullButton} onPress={addSubject}>
              <Text style={styles.buttonText}>Create subject</Text>
            </Pressable>
          </View>

          {sortedSubjects.map((subject) => {
            const subjectCompletion = percent(subject.completed, subject.target);
            return (
              <View style={styles.card} key={subject.id}>
                <View style={styles.subjectHeader}>
                  <Text style={styles.subjectName}>{subject.name}</Text>
                  <Text style={styles.metric}>{subjectCompletion}% complete</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${subjectCompletion}%` }]} />
                </View>
                <Text style={styles.metric}>{subject.completed}/{subject.target} units • Performance score {subject.score}%</Text>
                <View style={styles.rowWrap}>
                  <Pressable style={styles.secondaryButton} onPress={() => updateSubject(subject.id, { completed: Math.max(0, subject.completed - 1) })}>
                    <Text style={styles.secondaryText}>- unit</Text>
                  </Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => updateSubject(subject.id, { completed: Math.min(subject.target, subject.completed + 1) })}>
                    <Text style={styles.secondaryText}>+ unit</Text>
                  </Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => updateSubject(subject.id, { score: Math.min(100, subject.score + 10) })}>
                    <Text style={styles.secondaryText}>Score +10</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

async function registerDailyReminder() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'stusk comply reminder',
      body: 'Do not forget to complete today’s study task and update your performance.',
    },
    trigger: { hour: 20, minute: 0, repeats: true },
  });
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#111827' },
  container: { flex: 1 },
  content: { padding: 18, paddingBottom: 40 },
  hero: { paddingVertical: 24 },
  appName: { color: '#ffffff', fontSize: 34, fontWeight: '800', textTransform: 'capitalize' },
  tagline: { color: '#c7d2fe', fontSize: 16, marginTop: 8, lineHeight: 22 },
  card: { backgroundColor: '#ffffff', borderRadius: 24, padding: 18, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, elevation: 3 },
  sectionTitle: { color: '#111827', fontSize: 18, fontWeight: '800', marginBottom: 12 },
  performance: { fontSize: 30, fontWeight: '900' },
  metric: { color: '#4b5563', fontSize: 14, marginTop: 6 },
  advice: { color: '#111827', fontSize: 15, marginTop: 10, lineHeight: 21 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  input: { flex: 1, borderColor: '#d1d5db', borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10, color: '#111827' },
  primaryButton: { backgroundColor: '#4f46e5', borderRadius: 14, paddingVertical: 13, paddingHorizontal: 18, marginBottom: 10 },
  fullButton: { backgroundColor: '#4f46e5', borderRadius: 14, padding: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontWeight: '800' },
  task: { borderColor: '#e5e7eb', borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 8 },
  taskDone: { backgroundColor: '#ecfdf5', borderColor: '#86efac' },
  taskText: { color: '#111827', fontSize: 15, fontWeight: '600' },
  doneText: { color: '#047857', textDecorationLine: 'line-through' },
  subjectHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  subjectName: { color: '#111827', fontSize: 18, fontWeight: '800' },
  progressTrack: { backgroundColor: '#e5e7eb', borderRadius: 999, height: 12, marginTop: 14, overflow: 'hidden' },
  progressFill: { backgroundColor: '#4f46e5', height: '100%', borderRadius: 999 },
  secondaryButton: { borderColor: '#4f46e5', borderWidth: 1, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14 },
  secondaryText: { color: '#4f46e5', fontWeight: '800' },
});
