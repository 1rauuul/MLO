import { fireEvent, render } from '@testing-library/react-native';
import type { AttemptSummary } from '@/features/evaluations/viewmodel/analytics.logic';
import type { EvaluationEngine } from '@/features/evaluations/viewmodel/useQuizEngine';

import type { PracticeSummary } from '@/features/exercises/viewmodel/usePracticeEngine';

import PracticeScreen from '@/features/exercises/view/ExercisesScreen';
import EvaluationFlow from '@/features/evaluations/view/EvaluationFlow';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockRecord = jest.fn(async () => {});
const mockMarkCompleted = jest.fn(async () => {});
const lessonSummary: PracticeSummary = {
  total: 5,
  correct: 1,
  accuracy: 0.2,
  byType: { order: { total: 5, correct: 1 } },
  byQuestion: [{ exerciseId: 'order-1', index: 0, type: 'order', correct: 1, total: 4 }],
};
const noneSummary: AttemptSummary = { total: 0, correct: 0, accuracy: 1, byType: {} };
const practiceSummary: AttemptSummary = {
  total: 4,
  correct: 3,
  accuracy: 0.75,
  byType: { order: { total: 3, correct: 0 }, fill: { total: 1, correct: 1 } },
};
let mockEvaluationSummary = noneSummary;

const evaluationItems = [
  {
    id: 'q1',
    evaluationId: 'evaluation-2',
    orderIndex: 0,
    type: 'mcq' as const,
    config: {},
    prompt: 'Reactivo acertado',
    options: ['a', 'b'],
    answer: 0,
    explanation: 'Explica el acierto',
  },
  {
    id: 'q2',
    evaluationId: 'evaluation-2',
    orderIndex: 1,
    type: 'mcq' as const,
    config: {},
    prompt: 'Reactivo errado',
    options: ['a', 'b'],
    answer: 1,
    explanation: 'Explica el error',
  },
];

const makeEvaluationEngine = (): EvaluationEngine => ({
  index: 0,
  total: 2,
  items: evaluationItems,
  question: evaluationItems[0]!,
  phase: 'summary',
  answers: [
    { type: 'mcq', chosen: 0 },
    { type: 'mcq', chosen: 0 },
  ],
  answer: null,
  canSend: false,
  isLast: false,
  correctCount: 1,
  outcomes: [true, false],
  touched: [true, true],
  summary: mockEvaluationSummary,
  runId: 1,
  setAnswer: jest.fn(),
  goPrev: jest.fn(),
  goTo: jest.fn(),
  send: jest.fn(),
  restart: jest.fn(),
});

let mockEvaluationEngine = makeEvaluationEngine();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ lesson: 'lesson-2' }),
  useRouter: () => ({ back: mockBack, navigate: jest.fn(), push: mockPush }),
  useNavigation: () => ({
    addListener: jest.fn(() => () => {}),
    setOptions: jest.fn(),
    dispatch: jest.fn(),
  }),
  useFocusEffect: jest.fn(),
  usePreventRemove: () => () => {},
}));
jest.mock('@/features/auth/viewmodel/useSession', () => ({
  useSession: () => ({
    location: { unitId: null, lessonId: null, lessonCode: null, section: null },
    record: jest.fn(),
    resumeHref: null,
    clear: jest.fn(),
  }),
}));
jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      bg: '#fff', card: '#fff', line: '#ddd', warning: '#f90', success: '#0a0', danger: '#f00',
      muted: '#777', text: '#111', primary: '#00f', soft: '#eee', onPrimary: '#fff',
    },
    scale: 1,
    spacing: { xl: 20, lg: 16, md: 12, sm: 8, xxl: 32 },
    radius: { card: 12, control: 8 },
    fonts: { mono: 'monospace' },
  }),
}));
jest.mock('@/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
jest.mock('@/features/modules/viewmodel/useLessonContent', () => ({
  useLessonContent: () => ({ lesson: { id: 'lesson-2', code: '2.1', title: 'Tema 2' } }),
}));
jest.mock('@/features/classes/viewmodel/useActiveGroup', () => ({
  useActiveGroup: () => null,
  useLessonCatalogId: () => 'base',
}));
jest.mock('@/features/exercises/viewmodel/usePracticeEngine', () => ({
  usePracticeEngine: () => ({ phase: 'summary', summary: lessonSummary, review: [] }),
}));
jest.mock('@/features/exercises/viewmodel/usePracticeResults', () => ({
  useRecordPracticeResult: () => jest.fn(async () => {}),
}));
jest.mock('@/features/modules/viewmodel/useModuleProgress', () => ({
  useModuleProgress: () => ({ markCompleted: mockMarkCompleted }),
}));
jest.mock('@/features/evaluations/viewmodel/useQuizEngine', () => ({
  useEvaluationForLesson: () => ({
    evaluation: { id: 'evaluation-2', lessonId: 'lesson-2', title: 'Evaluación', description: '' },
    questions: [],
    isLoading: false,
  }),
  useEvaluationEngine: () => ({ ...mockEvaluationEngine, summary: mockEvaluationSummary }),
  useRecordEvaluationResult: () => mockRecord,
}));
jest.mock('@/features/exercises/view/activities/ActivityView', () => ({ ActivityView: () => null }));
jest.mock('@/features/exercises/view/QuizOption', () => ({ QuizOption: () => null }));

beforeEach(() => {
  mockBack.mockClear();
  mockPush.mockClear();
  mockRecord.mockClear();
  mockMarkCompleted.mockClear();
  mockEvaluationSummary = noneSummary;
  mockEvaluationEngine = makeEvaluationEngine();
});

it('keeps the lesson recommendation and shows no exit button in the exercise summary', () => {
  const { getByRole, queryByRole } = render(<PracticeScreen />);

  expect(getByRole('button', { name: 'Repasar la lección' })).toBeTruthy();
  expect(queryByRole('button', { name: 'Regresar al tema' })).toBeNull();
  expect(queryByRole('button', { name: 'Volver a módulos' })).toBeNull();
});

it('muestra el desempeño por tipo y colapsa el desglose por pregunta', () => {
  const { getByRole, getByText, getAllByText, queryByText } = render(<PracticeScreen />);

  expect(getByText('Desempeño por tipo')).toBeTruthy();
  expect(queryByText('Desglose por pregunta')).toBeNull();

  fireEvent.press(getByRole('button', { name: 'Ver desglose completo' }));

  expect(getByText('Desglose por pregunta')).toBeTruthy();
  expect(getByText('Ordena · 1 de 4')).toBeTruthy();
  expect(getAllByText('25%').length).toBeGreaterThan(0);

  fireEvent.press(getByRole('button', { name: 'Ver desglose completo' }));

  expect(queryByText('Desglose por pregunta')).toBeNull();
});

it('shows no review action for an evaluation result with no recommendation', () => {
  const { queryByRole } = render(<EvaluationFlow />);

  expect(queryByRole('button', { name: 'Repasar la lección' })).toBeNull();
  expect(queryByRole('button', { name: 'Resolver ejercicios' })).toBeNull();
});

it('incluye opción múltiple en el desglose por tipo', () => {
  mockEvaluationSummary = {
    total: 2,
    correct: 1,
    accuracy: 0.5,
    byType: { mcq: { total: 2, correct: 1 } },
  };

  const { getByText, queryByText } = render(<EvaluationFlow />);

  expect(getByText('Puntaje final')).toBeTruthy();
  expect(queryByText('Desempeño por tipo')).toBeTruthy();
});

it('muestra el desglose por tipo cuando hay otros tipos de reactivo', () => {
  mockEvaluationSummary = practiceSummary;

  const { getByText } = render(<EvaluationFlow />);

  expect(getByText('Desempeño por tipo')).toBeTruthy();
});

it('muestra aciertos, errores, respuesta correcta y explicación por reactivo', () => {
  const { getByText, getByRole, queryByText } = render(<EvaluationFlow />);

  expect(queryByText('Reactivo acertado')).toBeNull();
  fireEvent.press(getByRole('button', { name: 'Revisar respuestas' }));
  expect(getByText('Reactivo acertado')).toBeTruthy();
  expect(getByText('Reactivo errado')).toBeTruthy();
  fireEvent.press(getByRole('button', { name: 'Reactivo 1: Reactivo acertado' }));
  expect(getByText('Respuesta correcta')).toBeTruthy();
  expect(getByText('Tu respuesta')).toBeTruthy();
  expect(getByText('Explica el acierto')).toBeTruthy();
  fireEvent.press(getByRole('tab', { name: 'Incorrectas' }));
  expect(queryByText('Reactivo acertado')).toBeNull();
  fireEvent.press(getByRole('button', { name: 'Reactivo 2: Reactivo errado' }));
  expect(getByText('Explica el error')).toBeTruthy();
});

it('permite reintentar la evaluación desde el resultado', () => {
  const { getByRole } = render(<EvaluationFlow />);

  fireEvent.press(getByRole('button', { name: 'Reintentar evaluación' }));
  expect(mockEvaluationEngine.restart).toHaveBeenCalledTimes(1);
});

it('registra un resultado nuevo en cada intento', () => {
  const { rerender } = render(<EvaluationFlow />);
  expect(mockRecord).toHaveBeenCalledTimes(1);

  mockEvaluationEngine = { ...makeEvaluationEngine(), runId: 2 };
  rerender(<EvaluationFlow />);

  expect(mockRecord).toHaveBeenCalledTimes(2);
});

it('routes the practice recommendation to exercises in the module group', () => {
  mockEvaluationSummary = practiceSummary;
  const { getByRole } = render(<EvaluationFlow />);

  fireEvent.press(getByRole('button', { name: 'Resolver ejercicios' }));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/(app)/(modules)/ejercicios',
    params: { lesson: 'lesson-2' },
  });
});

it('retains the lesson review action for a lesson recommendation', () => {
  mockEvaluationSummary = lessonSummary;
  const { getByRole, queryByRole } = render(<EvaluationFlow />);

  expect(queryByRole('button', { name: 'Resolver ejercicios' })).toBeNull();
  fireEvent.press(getByRole('button', { name: 'Repasar la lección' }));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/(app)/(modules)/lecciones/[id]',
    params: { id: 'lesson-2' },
  });
});
