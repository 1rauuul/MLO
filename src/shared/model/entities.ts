export type LearningStyle = 'Activo' | 'Reflexivo' | 'Teórico' | 'Pragmático';

export type Complexity = 'Fundamental' | 'Intermedio' | 'Avanzado';

export type UnitColor =
  | 'blue'
  | 'violet'
  | 'green'
  | 'amber'
  | 'orange'
  | 'rose'
  | 'teal';

export type ActivityType = 'order' | 'match' | 'fill' | 'crossword' | 'mcq';

export type LocationSection = 'hub' | 'lesson' | 'example' | 'exercise' | 'quiz';

export type ExerciseType = Exclude<ActivityType, 'mcq'>;

export const EXERCISE_TYPES: ExerciseType[] = ['order', 'fill', 'match', 'crossword'];

export const ACTIVITY_TYPES: ActivityType[] = [...EXERCISE_TYPES, 'mcq'];

export interface MatchPair {
  left: string;
  right: string;
}

export interface CrosswordEntry {
  word: string;
  clue: string;
  row: number;
  col: number;
  direction: 'across' | 'down';
}

export interface ExerciseConfig {
  sentences?: string[];
  bank?: string[];
  pairs?: MatchPair[];
  crossword?: { rows: number; cols: number; entries: CrosswordEntry[] };
}

export type ImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export type ContentBlock =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'numbers'; items: string[] }
  | { type: 'table'; header: string[]; rows: string[][] }
  | {
      type: 'image';
      src: string;
      localSrc?: string;
      mime: ImageMime;
      width: number;
      height: number;
      alt: string;
      caption?: string;
      mediaId?: string;
    }
  | { type: 'video'; url: string; title: string };

export interface Unit {
  id: string;
  number: number;
  title: string;
  description: string;
  difficulty: Complexity;
  color: UnitColor;
}

/** Subtema: agrupa N lecciones, ejemplos, ejercicios y evaluaciones. */
export interface Topic {
  id: string;
  unitId: string;
  title: string;
  summary: string;
  position: number;
}

export interface Lesson {
  id: string;
  unitId: string;
  topicId?: string;
  code: string;
  title: string;
  eyebrow: string;
  body: string;
  codeSample: string;
  contextTitle: string;
  contextBody: string;
  synthesis: string[];
  content: ContentBlock[];
  position: number;
}

export interface ExampleStep {
  text: string;
  why: string;
}

export interface Example {
  id: string;
  lessonId: string;
  topicId?: string;
  type: ExerciseType;
  title: string;
  prompt: string;
  config: ExerciseConfig;
  steps: ExampleStep[];
  hints: string[];
  explanation: string;
  /** Clase(s) que publicaron este ejemplo extra; undefined si es del core. */
  className?: string;
}

export interface Exercise {
  id: string;
  lessonId: string;
  topicId?: string;
  type: ExerciseType;
  prompt: string;
  instructions: string;
  correctOrder: string[];
  config: ExerciseConfig;
  explanation: string;
  /** Clase(s) que publicaron este ejercicio extra; undefined si es del core. */
  className?: string;
}

/** Bloques extra publicados por una o varias clases para una lección. */
export interface LessonClassExtra {
  id: string;
  lessonId: string;
  title: string;
  blocks: ContentBlock[];
  classNames: string[];
}

export interface AccountClass {
  classId: string;
  classCode: string;
  className: string;
  teacherName: string | null;
  version: number;
  joinedAt: string;
  /** Curso al que pertenece la clase; el contenido de la clase se suma a ese catálogo. */
  courseCatalogId: string;
}

export interface Evaluation {
  id: string;
  lessonId: string;
  topicId?: string;
  title: string;
  description: string;
  questionCount?: number;
  exerciseCount?: number;
}

export interface Question {
  id: string;
  evaluationId: string;
  orderIndex: number;
  type: ActivityType;
  config: ExerciseConfig;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Attempt {
  id: number;
  accountId: number;
  source: 'practice' | 'evaluation';
  itemId: string;
  itemType: ActivityType;
  lessonId: string;
  correct: boolean;
  scoreCorrect: number;
  scoreTotal: number;
  createdAt: string;
}

export interface EvaluationResult {
  id: number;
  evaluationId: string;
  score: number;
  correctCount: number;
  totalCount: number;
  createdAt: string;
}

/** Resultado agregado de un sorteo de práctica completado. */
export interface PracticeResult {
  id: number;
  lessonId: string;
  score: number;
  correctCount: number;
  totalCount: number;
  createdAt: string;
}

export interface Account {
  id: number;
  username: string;
  /** Identidad estable de la persona ante el panel; viaja en el respaldo. */
  externalKey: string;
  displayName: string;
  /** Correo de recuperación; las cuentas viejas pueden no tenerlo. */
  email: string | null;
  createdAt: string;
}

export interface LearnerProfile {
  id: number;
  accountId: number;
  learningStyle: LearningStyle;
  darkMode: boolean;
  largeText: boolean;
}

export interface ModuleProgress {
  lessonId: string;
  completed: boolean;
  updatedAt: string;
}
