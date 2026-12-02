import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fireEvent, render } from '@testing-library/react-native';

import TopicScreen from '@/features/modules/view/TopicScreen';
import { parseCourseManifest } from '@/shared/services/content/coursesV3';
import type {
  Evaluation,
  Example,
  Exercise,
  Lesson,
  Topic,
  Unit,
} from '@/shared/model/entities';

const fixture = JSON.parse(
  readFileSync(
    join(__dirname, '..', '..', '..', '..', 'shared', 'services', 'content', 'remote', '__fixtures__', 'v3', 'x03', 'manifest-topics.json'),
    'utf8',
  ),
) as unknown;
const release = parseCourseManifest(fixture, 'demo');

const topic: Topic = {
  id: 'demo-t1',
  unitId: 'demo-u1',
  title: 'Subtema con varias actividades',
  summary: 'Dos lecciones y dos evaluaciones.',
  position: 0,
};
const unit: Unit = {
  id: 'demo-u1',
  number: 1,
  title: 'Fundamentos',
  description: 'Unidad de ejemplo.',
  difficulty: 'Fundamental',
  color: 'blue',
};
const lessons = release.lessons as unknown as Lesson[];
const examples = release.examples as unknown as Example[];
const exercises = release.exercises as unknown as Exercise[];
const evaluations = release.evaluations as unknown as Evaluation[];

let mockHub: Record<string, unknown> = {};
const mockPush = jest.fn();
const mockDismissTo = jest.fn();
const mockUseLessonHub = jest.fn();
let mockParams: Record<string, string> = { id: 'demo-t1' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    dismissTo: mockDismissTo,
  }),
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/modules/viewmodel/useCourses', () => ({
  useCourses: () => ({ activeCatalogId: 'demo' }),
}));
jest.mock('@/features/modules/viewmodel/useLessonHub', () => ({
  useLessonHub: (...args: unknown[]) => {
    mockUseLessonHub(...args);
    return mockHub;
  },
}));
jest.mock('@/features/auth/viewmodel/useSession', () => ({
  useSession: () => ({ record: jest.fn() }),
}));
let mockRounds: unknown[] = [];
jest.mock('@/features/exercises/viewmodel/usePracticeResults', () => ({
  usePracticeHistory: () => ({
    results: mockRounds,
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));
jest.mock('@/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      bg: '#fff',
      card: '#fff',
      line: '#ddd',
      warning: '#f90',
      success: '#0a0',
      danger: '#f00',
      muted: '#777',
      text: '#111',
      primary: '#00f',
      soft: '#eee',
      onPrimary: '#fff',
    },
    scale: 1,
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
    radius: { card: 12, control: 8, tile: 20, pill: 99 },
    fonts: { mono: 'monospace', sans: 'System' },
  }),
}));

function makeHub(overrides: Record<string, unknown> = {}) {
  mockHub = {
    topic,
    unit,
    lessons,
    examples,
    exercises,
    evaluations,
    completed: false,
    isLoading: false,
    error: null,
    refresh: jest.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  mockPush.mockClear();
  mockDismissTo.mockClear();
  mockUseLessonHub.mockClear();
  mockParams = { id: 'demo-t1' };
  mockRounds = [];
  makeHub();
});

describe('TopicScreen', () => {
  it('muestra descripción y ruta vertical con las secciones disponibles', () => {
    const { getByText, getByLabelText, queryByLabelText } = render(<TopicScreen />);

    expect(getByText('Subtema con varias actividades')).toBeTruthy();
    expect(getByText('En progreso')).toBeTruthy();
    expect(getByText(topic.summary)).toBeTruthy();
    expect(getByText('Ruta de aprendizaje')).toBeTruthy();
    expect(getByLabelText('Ejemplos. Demostración y acompañamiento')).toBeTruthy();
    expect(getByLabelText('Ejercicios. Pon en práctica lo aprendido')).toBeTruthy();
    expect(getByLabelText('Lecciones. Contenido teórico')).toBeTruthy();
    expect(queryByLabelText('Evaluación. 1 evaluación disponible')).toBeNull();
  });

  it('prefiere el catálogo del parámetro sobre el curso activo', () => {
    mockParams = { id: 'demo-t1', catalog: 'otro' };

    render(<TopicScreen />);

    expect(mockUseLessonHub).toHaveBeenCalledWith('demo-t1', 'otro');
  });

  it('marca la lección leída aunque sus actividades del subtema sigan pendientes', () => {
    const first = lessons[0]!;
    makeHub({ readMap: { [first.id]: true } });

    const { getByLabelText } = render(<TopicScreen />);

    fireEvent.press(getByLabelText('Lecciones. Contenido teórico'));
    expect(getByLabelText(`${first.code} ${first.title}, completado`)).toBeTruthy();
  });

  it('vuelve al curso, no a Inicio, desde el hub', () => {
    const { getByRole } = render(<TopicScreen />);

    fireEvent.press(getByRole('button', { name: 'Volver' }));

    expect(mockDismissTo).toHaveBeenCalledWith({
      pathname: '/curso/[id]',
      params: { id: 'demo' },
    });
  });

  it('abre los ejemplos y ejercicios del subtema', () => {
    const { getByLabelText } = render(<TopicScreen />);

    fireEvent.press(getByLabelText('Ejemplos. Demostración y acompañamiento'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/ejemplos',
      params: { lesson: 'demo-l1.1' },
    });

    fireEvent.press(getByLabelText('Ejercicios. Pon en práctica lo aprendido'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/ejercicios',
      params: { lesson: 'demo-l1.1' },
    });
  });

  it('abre el historial cuando ya se terminó una ronda', () => {
    mockRounds = [
      {
        id: 1,
        lessonId: 'demo-l1.1',
        score: 80,
        correctCount: 8,
        totalCount: 10,
        createdAt: '2026-12-01T10:30:00.000Z',
      },
    ];

    const { getByLabelText } = render(<TopicScreen />);

    fireEvent.press(getByLabelText('Ejercicios. Pon en práctica lo aprendido'));
    expect(mockPush).toHaveBeenCalledWith('/ejercicios/historial?lesson=demo-l1.1');
  });

  it('expande y colapsa la lista de lecciones', () => {
    const first = lessons[0]!;
    const second = lessons[1]!;
    makeHub({
      lessons: [
        { ...first, code: '1.1.1' },
        { ...second, code: '1.1.2' },
      ],
    });

    const { getByLabelText, queryByLabelText } = render(<TopicScreen />);

    expect(queryByLabelText('1.1.1 Primera lección')).toBeNull();
    expect(getByLabelText('Lecciones. Contenido teórico').props.accessibilityState).toEqual({
      expanded: false,
    });

    fireEvent.press(getByLabelText('Lecciones. Contenido teórico'));

    expect(getByLabelText('1.1.1 Primera lección')).toBeTruthy();
    expect(getByLabelText('1.1.2 Segunda lección')).toBeTruthy();
    expect(getByLabelText('Lecciones. Contenido teórico').props.accessibilityState).toEqual({
      expanded: true,
    });

    fireEvent.press(getByLabelText('Lecciones. Contenido teórico'));
    expect(queryByLabelText('1.1.1 Primera lección')).toBeNull();
    expect(getByLabelText('Lecciones. Contenido teórico').props.accessibilityState).toEqual({
      expanded: false,
    });
  });

  it('abre la pantalla de evaluaciones del subtema', () => {
    const { getByLabelText } = render(<TopicScreen />);

    fireEvent.press(getByLabelText('Evaluación. 2 evaluaciones disponibles'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/tema/[id]/evaluaciones',
      params: { id: 'demo-t1', catalog: 'demo' },
    });
  });

  it('abre directo la única lección', () => {
    makeHub({ lessons: [lessons[0]], evaluations: [evaluations[0]] });

    const { getByLabelText, queryByText } = render(<TopicScreen />);

    expect(queryByText('Primera lección')).toBeNull();
    fireEvent.press(getByLabelText('Lecciones. Contenido teórico'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/lecciones/[id]',
      params: { id: 'demo-l1.1' },
    });
  });

  it('marca el subtema completado', () => {
    makeHub({ completed: true });

    const { getByText } = render(<TopicScreen />);

    expect(getByText('Subtema completado')).toBeTruthy();
  });

  it('muestra un estado vacío cuando el subtema no tiene contenido', () => {
    makeHub({ lessons: [], examples: [], exercises: [], evaluations: [] });

    const { getByText } = render(<TopicScreen />);

    expect(getByText('Sin contenido')).toBeTruthy();
    expect(getByText('Este subtema aún no tiene lecciones ni actividades.')).toBeTruthy();
  });

  it('no rompe enlaces v2 antiguos que llegan sin subtema resoluble', () => {
    makeHub({ topic: null, unit: null, lessons: [], examples: [], exercises: [], evaluations: [] });

    const { getByText } = render(<TopicScreen />);

    expect(getByText('Subtema no encontrado')).toBeTruthy();
    expect(getByText('Este subtema ya no está disponible.')).toBeTruthy();
  });
});
