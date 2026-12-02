import { fireEvent, render } from '@testing-library/react-native';

import EvaluationsScreen from '@/features/evaluations/view/EvaluationsScreen';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/evaluations/viewmodel/useEvaluationsCatalog', () => ({
  useEvaluationsCatalog: () => ({
    summaries: [
      {
        id: 'eval-1',
        lessonId: 'lesson-1',
        title: 'Modelado de la biblioteca',
        description: '',
        lessonTitle: 'De la biblioteca a las tablas',
        unitNumber: 1,
      },
      {
        id: 'eval-2',
        lessonId: 'lesson-2',
        title: 'Evaluación de prueba',
        description: '',
        lessonTitle: 'Consultar préstamos',
        unitNumber: 1,
      },
    ],
    bestScores: { 'eval-1': 85 },
    isLoading: false,
    error: null,
  }),
}));
jest.mock('@/features/profile/viewmodel/useRecentResults', () => ({
  useRecentResults: () => ({
    results: [
      {
        id: 3,
        evaluationId: 'eval-1',
        score: 85,
        correctCount: 17,
        totalCount: 20,
        createdAt: '2026-12-01T10:30:00.000Z',
      },
    ],
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));
jest.mock('@/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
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
});

it('marca como aprobada la evaluación con mejor puntaje suficiente', () => {
  const { getAllByText, getByText } = render(<EvaluationsScreen />);

  expect(getAllByText('Aprobada')).toHaveLength(1);
  expect(getByText('Resultados')).toBeTruthy();
});

it('abre el detalle de un resultado guardado', () => {
  const { getByLabelText } = render(<EvaluationsScreen />);

  fireEvent.press(getByLabelText('Abrir resultado de Modelado de la biblioteca, 85%'));

  expect(mockPush).toHaveBeenCalledWith(
    '/(app)/(evaluations)/evaluaciones/resultado/3',
  );
});

it('abre la evaluación seleccionada', () => {
  const { getByLabelText } = render(<EvaluationsScreen />);

  fireEvent.press(getByLabelText('Abrir evaluación Evaluación de prueba'));

  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/(app)/(evaluations)/evaluacion',
    params: { lesson: 'lesson-2' },
  });
});
