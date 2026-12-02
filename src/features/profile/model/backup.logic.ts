import type { ExampleState } from '@/features/exercises/model/exampleStateRepository';

import { isBoolean, isNumber, isRecord, isString, isStringOrNull } from '@/shared/utils/validate';

export const PROGRESS_BACKUP_VERSION = 5;

export interface BackupStudent {
  /** Identidad estable de la persona ante el panel. */
  externalKey: string;
}

export interface BackupClass {
  classId: string;
  code: string;
  name: string;
  teacherName: string | null;
  /** Curso de la clase; los respaldos v4 y anteriores se importan como `base`. */
  courseCatalogId: string;
  courseTitle: string | null;
}

export interface BackupAttempt {
  source: 'practice' | 'evaluation';
  itemId: string;
  itemType: string;
  lessonId: string;
  correct: boolean;
  scoreCorrect: number;
  scoreTotal: number;
  createdAt: string;
}

export interface BackupPracticeResult {
  lessonId: string;
  score: number;
  correctCount: number;
  totalCount: number;
  detail: string;
  createdAt: string;
}

export interface BackupExampleState {
  lessonId: string;
  payload: ExampleState;
  updatedAt: string;
}

export interface BackupLastLocation {
  unitId: string | null;
  lessonId: string | null;
  lessonCode: string | null;
  section: string | null;
  updatedAt: string;
}

export interface ProgressBackup {
  version: 5;
  exportedAt: string;
  student: BackupStudent | null;
  classes: BackupClass[];
  moduleProgress: {
    lessonId: string;
    completed: boolean;
    updatedAt: string;
  }[];
  attempts: BackupAttempt[];
  evaluationResults: {
    evaluationId: string;
    score: number;
    correctCount: number;
    totalCount: number;
    createdAt: string;
  }[];
  /** Historial de sorteos; opcional para respaldos anteriores a esta versión. */
  practiceResults?: BackupPracticeResult[];
  exampleState: BackupExampleState[];
  lastLocation: BackupLastLocation | null;
}

function parseExampleState(value: unknown): ExampleState {
  if (
    !isRecord(value) ||
    !Array.isArray(value.drawExampleIds) ||
    !Array.isArray(value.drawExerciseIds) ||
    !Array.isArray(value.seenExampleIds) ||
    !isNumber(value.exampleIndex)
  ) {
    throw new Error('El estado de ejemplos del respaldo no es válido.');
  }
  return {
    drawExampleIds: value.drawExampleIds.filter(isString),
    drawExerciseIds: value.drawExerciseIds.filter(isString),
    seenExampleIds: value.seenExampleIds.filter(isString),
    exampleIndex: value.exampleIndex,
  };
}

function parseAttempt(value: unknown): BackupAttempt {
  if (
    !isRecord(value) ||
    (value.source !== 'practice' && value.source !== 'evaluation') ||
    !isString(value.itemId) ||
    !isString(value.itemType) ||
    !isString(value.lessonId) ||
    !isBoolean(value.correct) ||
    !isString(value.createdAt) ||
    (value.scoreCorrect !== undefined && !isNumber(value.scoreCorrect)) ||
    (value.scoreTotal !== undefined && !isNumber(value.scoreTotal))
  ) {
    throw new Error('Los intentos del respaldo no son válidos.');
  }
  return {
    source: value.source,
    itemId: value.itemId,
    itemType: value.itemType,
    lessonId: value.lessonId,
    correct: value.correct,
    scoreCorrect: isNumber(value.scoreCorrect) ? value.scoreCorrect : value.correct ? 1 : 0,
    scoreTotal: isNumber(value.scoreTotal) ? value.scoreTotal : 1,
    createdAt: value.createdAt,
  };
}

function parseLastLocation(value: unknown): BackupLastLocation | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (
    !isRecord(value) ||
    !isStringOrNull(value.unitId) ||
    !isStringOrNull(value.lessonId) ||
    !isStringOrNull(value.lessonCode) ||
    !isStringOrNull(value.section) ||
    !isString(value.updatedAt)
  ) {
    throw new Error('La ubicación del respaldo no es válida.');
  }
  return {
    unitId: value.unitId,
    lessonId: value.lessonId,
    lessonCode: value.lessonCode,
    section: value.section,
    updatedAt: value.updatedAt,
  };
}

export function parseProgressBackup(raw: string): ProgressBackup {
  const value: unknown = JSON.parse(raw);
  if (
    !isRecord(value) ||
    (value.version !== 1 &&
      value.version !== 2 &&
      value.version !== 3 &&
      value.version !== 4 &&
      value.version !== 5)
  ) {
    throw new Error('Formato de respaldo no compatible.');
  }
  const version = value.version as 1 | 2 | 3 | 4 | 5;

  const moduleProgress = value.moduleProgress;
  const attempts = value.attempts;
  const evaluationResults = value.evaluationResults;
  if (
    !isString(value.exportedAt) ||
    !Array.isArray(moduleProgress) ||
    !Array.isArray(attempts) ||
    !Array.isArray(evaluationResults)
  ) {
    throw new Error('El respaldo está incompleto.');
  }

  if (
    !moduleProgress.every(
      item =>
        isRecord(item) &&
        isString(item.lessonId) &&
        isBoolean(item.completed) &&
        isString(item.updatedAt),
    )
  ) {
    throw new Error('El progreso del respaldo no es válido.');
  }

  if (
    !evaluationResults.every(
      item =>
        isRecord(item) &&
        isString(item.evaluationId) &&
        isNumber(item.score) &&
        isNumber(item.correctCount) &&
        isNumber(item.totalCount) &&
        isString(item.createdAt),
    )
  ) {
    throw new Error('Los resultados del respaldo no son válidos.');
  }

  const practiceResults = value.practiceResults;
  if (practiceResults !== undefined) {
    if (
      !Array.isArray(practiceResults) ||
      !practiceResults.every(
        item =>
          isRecord(item) &&
          isString(item.lessonId) &&
          isNumber(item.score) &&
          isNumber(item.correctCount) &&
          isNumber(item.totalCount) &&
          isString(item.detail) &&
          isString(item.createdAt),
      )
    ) {
      throw new Error('El historial de práctica del respaldo no es válido.');
    }
  }

  const isV2 = version >= 2;
  const exampleState = isV2 ? value.exampleState : [];
  if (
    isV2 &&
    (!Array.isArray(exampleState) ||
      !exampleState.every(
        item =>
          isRecord(item) &&
          isString(item.lessonId) &&
          isString(item.updatedAt) &&
          isRecord(item.payload),
      ))
  ) {
    throw new Error('El estado de ejemplos del respaldo no es válido.');
  }

  let student: BackupStudent | null = null;
  if (version >= 4 && value.student !== null && value.student !== undefined) {
    if (!isRecord(value.student) || !isString(value.student.externalKey)) {
      throw new Error('La identidad del respaldo no es válida.');
    }
    if (value.student.externalKey.trim().length === 0) {
      throw new Error('La identidad del respaldo está vacía.');
    }
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        value.student.externalKey,
      )
    ) {
      throw new Error('La identidad del respaldo no es un UUID válido.');
    }
    student = { externalKey: value.student.externalKey };
  }

  let classes: BackupClass[] = [];
  if (version >= 4 && value.classes !== null && value.classes !== undefined) {
    if (!Array.isArray(value.classes)) {
      throw new Error('Las clases del respaldo no son válidas.');
    }
    const seen = new Set<string>();
    classes = value.classes.map(item => {
      if (
        !isRecord(item) ||
        !isString(item.classId) ||
        !isString(item.code) ||
        !isString(item.name) ||
        (item.teacherName !== null && item.teacherName !== undefined && !isString(item.teacherName))
      ) {
        throw new Error('Una clase del respaldo no es válida.');
      }
      if (seen.has(item.classId)) {
        throw new Error('El respaldo repite una clase.');
      }
      seen.add(item.classId);
      return {
        classId: item.classId,
        code: item.code,
        name: item.name,
        teacherName: isString(item.teacherName) ? item.teacherName : null,
        courseCatalogId:
          isString(item.courseCatalogId) && item.courseCatalogId.trim().length > 0
            ? item.courseCatalogId
            : 'base',
        courseTitle: isString(item.courseTitle) && item.courseTitle.trim().length > 0
          ? item.courseTitle
          : null,
      };
    });
  }

  return {
    version: PROGRESS_BACKUP_VERSION,
    exportedAt: value.exportedAt,
    student,
    classes,
    moduleProgress: moduleProgress as ProgressBackup['moduleProgress'],
    attempts: attempts.map(parseAttempt),
    evaluationResults: evaluationResults as ProgressBackup['evaluationResults'],
    practiceResults: ((practiceResults ?? []) as BackupPracticeResult[]).map(item => ({
      lessonId: item.lessonId,
      score: item.score,
      correctCount: item.correctCount,
      totalCount: item.totalCount,
      detail: item.detail,
      createdAt: item.createdAt,
    })),
    exampleState: (exampleState as BackupExampleState[]).map(item => ({
      lessonId: item.lessonId,
      payload: parseExampleState(item.payload),
      updatedAt: item.updatedAt,
    })),
    lastLocation: isV2 ? parseLastLocation(value.lastLocation) : null,
  };
}
