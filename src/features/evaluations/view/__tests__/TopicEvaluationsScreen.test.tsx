import { fireEvent, render } from '@testing-library/react-native';

import TopicEvaluationsScreen from '@/features/evaluations/view/TopicEvaluationsScreen';

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
const mockBack = jest.fn();
let mockHub: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'topic-1', catalog: 'demo' }),
  useRouter: () => ({ push: mockPush, dismissTo: mockDismissTo, back: mockBack }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/modules/viewmodel/useCourses', () => ({
  useCourses: () => ({ activeCatalogId: 'demo' }),
}));
jest.mock('@/features/modules/viewmodel/useLessonHub', () => ({
  useLessonHub: () => mockHub,
}));
jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      bg: '#fff', card: '#fff', line: '#ddd', warning: '#f90', success: '#0a0', danger: '#f00',
      muted: '#777', text: '#111', primary: '#00f', soft: '#eee', onPrimary: '#fff',
    },
    scale: 1,
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 },
    radius: { card: 12, control: 8, pill: 99, tile: 20 },
    fonts: { mono: 'monospace', sans: 'System' },
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockHub = {
    topic: { id: 'topic-1', unitId: 'unit-1', title: 'Subtema', summary: '', position: 0 },
    evaluations: [
      {
        id: 'evaluation-1',
        lessonId: 'lesson-1',
        topicId: 'topic-1',
        title: 'Evaluación uno',
        description: 'Descripción uno',
        questionCount: 10,
        exerciseCount: 5,
      },
      {
        id: 'evaluation-2',
        lessonId: 'lesson-2',
        topicId: 'topic-1',
        title: 'Evaluación dos',
        description: '',
        questionCount: 10,
        exerciseCount: 5,
      },
    ],
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  };
});

it('lista las evaluaciones del subtema y abre la seleccionada', () => {
  const { getByText, getByLabelText } = render(<TopicEvaluationsScreen />);

  expect(getByText('Evaluación uno')).toBeTruthy();
  expect(getByText('Evaluación dos')).toBeTruthy();

  fireEvent.press(getByLabelText('Abrir evaluación Evaluación dos'));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/evaluacion',
    params: { lesson: 'lesson-2', evaluationId: 'evaluation-2', catalog: 'demo' },
  });
});

it('vuelve al subtema', () => {
  const { getByRole } = render(<TopicEvaluationsScreen />);

  fireEvent.press(getByRole('button', { name: 'Volver' }));

  expect(mockDismissTo).toHaveBeenCalledWith({
    pathname: '/tema/[id]',
    params: { id: 'topic-1', catalog: 'demo' },
  });
});

it('muestra el vacío cuando el subtema no tiene evaluaciones', () => {
  mockHub = { ...mockHub, evaluations: [] };

  const { getByText } = render(<TopicEvaluationsScreen />);

  expect(getByText('Sin evaluaciones')).toBeTruthy();
});
