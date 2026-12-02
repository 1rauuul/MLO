import { fireEvent, render, waitFor } from '@testing-library/react-native';

import type { Evaluation, Exercise, Lesson } from '@/shared/model/entities';

import LessonDetailScreen from '@/features/modules/view/LessonScreen';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockDismissTo = jest.fn();
const mockMarkCompleted = jest.fn(async () => {});
const mockUseEvaluationForLesson = jest.fn();

const lessonOne: Lesson = {
  id: 'lesson-1',
  unitId: 'u1',
  topicId: 'topic-1',
  code: '1.1.1',
  title: 'Organizar una pantalla de catálogo',
  eyebrow: 'Unidad 1 · Subtema 1',
  body: '',
  codeSample: '',
  contextTitle: '',
  contextBody: '',
  synthesis: [],
  content: [],
  position: 0,
};
const lessonTwo: Lesson = {
  ...lessonOne,
  id: 'lesson-2',
  code: '1.1.2',
  title: 'Tipografía, color y espaciado',
  position: 1,
};
const lessonThree: Lesson = {
  ...lessonOne,
  id: 'lesson-3',
  code: '1.1.3',
  title: 'Bienvenida al laboratorio de interfaces',
  position: 2,
};
const otherTopicLesson: Lesson = {
  ...lessonOne,
  id: 'lesson-4',
  topicId: 'topic-2',
  code: '1.2.1',
  title: 'Otro subtema',
  position: 0,
};
const exercise: Exercise = {
  id: 'exercise-1',
  lessonId: 'lesson-1',
  type: 'fill',
  prompt: 'Completa el enunciado',
  instructions: '',
  correctOrder: [],
  config: { sentences: ['El {{foco}} guía la lectura.'] },
  explanation: '',
};
const evaluation: Evaluation = {
  id: 'evaluation-1',
  lessonId: 'lesson-1',
  title: 'Evaluación del subtema',
  description: '',
};

let mockLessonId = 'lesson-2';
let mockUnitLessons: Lesson[] = [];
let mockExercises: Exercise[] = [];
let mockEvaluation: Evaluation | null = null;

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: mockLessonId }),
  useRouter: () => ({
    back: mockBack,
    push: mockPush,
    navigate: mockNavigate,
    dismissTo: mockDismissTo,
  }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      bg: '#fff', card: '#fff', line: '#ddd', warning: '#f90', success: '#0a0', danger: '#f00',
      muted: '#777', text: '#111', primary: '#00f', soft: '#eee', onPrimary: '#fff',
    },
    scale: 1,
    spacing: { xl: 20, lg: 16, md: 12, sm: 8, xxl: 32 },
    radius: { card: 12, control: 8, pill: 99, tile: 20 },
    fonts: { mono: 'monospace' },
  }),
}));
jest.mock('@/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
jest.mock('@/features/modules/view/RichContent', () => ({ RichContent: () => null }));
jest.mock('@/features/modules/viewmodel/useLessonContent', () => ({
  useLessonContent: (id: string | null) => ({
    lesson: mockUnitLessons.find(lesson => lesson.id === id) ?? null,
    examples: [],
    lessonExtras: [],
    isLoading: false,
  }),
}));
jest.mock('@/features/exercises/viewmodel/useExerciseEngine', () => ({
  useExercisesForLesson: () => ({ exercises: mockExercises, isLoading: false }),
}));
jest.mock('@/features/evaluations/viewmodel/useQuizEngine', () => ({
  useEvaluationForLesson: (...args: unknown[]) => {
    mockUseEvaluationForLesson(...args);
    return { evaluation: mockEvaluation, questions: [], isLoading: false };
  },
}));
jest.mock('@/features/modules/viewmodel/useModuleProgress', () => ({
  useModuleProgress: () => ({ markCompleted: mockMarkCompleted }),
}));
jest.mock('@/features/classes/viewmodel/useActiveGroup', () => ({
  useActiveGroup: () => 'group-1',
  useLessonCatalogId: () => 'base',
}));
jest.mock('@/features/modules/viewmodel/useCatalog', () => ({
  useCatalog: () => ({
    lessonsByUnit: { u1: mockUnitLessons },
    completionMap: {},
    refresh: jest.fn(),
    isLoading: false,
  }),
}));
jest.mock('@/features/auth/viewmodel/useSession', () => ({
  useSession: () => ({ record: jest.fn() }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockLessonId = 'lesson-2';
  mockUnitLessons = [lessonOne, lessonTwo, lessonThree, otherTopicLesson];
  mockExercises = [exercise];
  mockEvaluation = null;
});

it('Terminar en una lección intermedia vuelve al hub y no ofrece ejemplos', async () => {
  const { getByRole, queryByRole } = render(<LessonDetailScreen />);

  expect(queryByRole('button', { name: 'Terminar y seguir a ejemplos' })).toBeNull();
  fireEvent.press(getByRole('button', { name: 'Terminar' }));

  await waitFor(() =>
    expect(mockDismissTo).toHaveBeenCalledWith({
      pathname: '/tema/[id]',
      params: { id: 'topic-1', catalog: 'base' },
    }),
  );
  expect(mockMarkCompleted).toHaveBeenCalledWith('lesson-2');
  expect(mockPush).not.toHaveBeenCalled();
});

it('La última lección del subtema termina en ejemplos o regresa a lecciones', async () => {
  mockLessonId = 'lesson-3';
  const { getByRole } = render(<LessonDetailScreen />);

  fireEvent.press(getByRole('button', { name: 'Terminar y seguir a ejemplos' }));

  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/ejemplos',
      params: { lesson: 'lesson-1' },
    }),
  );
  expect(mockMarkCompleted).toHaveBeenCalledWith('lesson-3');

  mockMarkCompleted.mockClear();
  fireEvent.press(getByRole('button', { name: 'Regresar a lecciones' }));

  await waitFor(() =>
    expect(mockDismissTo).toHaveBeenCalledWith({
      pathname: '/tema/[id]',
      params: { id: 'topic-1', catalog: 'base' },
    }),
  );
  expect(mockMarkCompleted).toHaveBeenCalledWith('lesson-3');
});

it('La última lección sin ejemplos solo muestra Terminar', async () => {
  mockLessonId = 'lesson-3';
  mockExercises = [];
  const { getByRole, queryByRole } = render(<LessonDetailScreen />);

  expect(queryByRole('button', { name: 'Terminar y seguir a ejemplos' })).toBeNull();
  fireEvent.press(getByRole('button', { name: 'Terminar' }));

  await waitFor(() =>
    expect(mockDismissTo).toHaveBeenCalledWith({
      pathname: '/tema/[id]',
      params: { id: 'topic-1', catalog: 'base' },
    }),
  );
});

it('La última lección sin ejemplos sigue a la evaluación cuando existe', async () => {
  mockLessonId = 'lesson-3';
  mockExercises = [];
  mockEvaluation = evaluation;
  const { getByRole } = render(<LessonDetailScreen />);

  fireEvent.press(getByRole('button', { name: 'Terminar y seguir a la evaluación' }));

  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/evaluacion',
      params: {
        lesson: 'lesson-1',
        catalog: 'base',
        evaluationId: 'evaluation-1',
      },
    }),
  );
  expect(mockUseEvaluationForLesson).toHaveBeenCalledWith(
    'lesson-1',
    null,
    'base',
    'group-1',
  );
});

it('Volver desde la lección abre el hub sin marcarla completada', () => {
  const { getByRole } = render(<LessonDetailScreen />);

  fireEvent.press(getByRole('button', { name: 'Volver' }));

  expect(mockDismissTo).toHaveBeenCalledWith({
    pathname: '/tema/[id]',
    params: { id: 'topic-1', catalog: 'base' },
  });
  expect(mockMarkCompleted).not.toHaveBeenCalled();
});
