import type { SQLiteDatabase } from 'expo-sqlite';

import {
  insertEvaluationResult,
  selectEvaluationBestScores,
  selectEvaluationByLesson,
  selectEvaluationById,
  selectSelectedExercises,
  selectEvaluationResultById,
  selectEvaluationScoresByLesson,
  selectEvaluationSummaries,
  selectEvaluationsByTopic,
  selectQuestions,
  selectRecentEvaluationResults,
} from '@/features/evaluations/model/evaluationRepository';

function makeDb(overrides: Record<string, jest.Mock> = {}) {
  const calls = {
    runAsync: jest.fn(async () => ({ changes: 1, lastInsertRowId: 0 })),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
    ...overrides,
  };
  return { db: calls as unknown as SQLiteDatabase, calls };
}

describe('evaluationRepository', () => {
  it('selectEvaluationByLesson mapea la evaluación', async () => {
    const { db, calls } = makeDb({
      getFirstAsync: jest.fn(async () => ({
        id: 'ev1.2',
        lesson_id: 'l1.2',
        title: 'Evaluación',
        description: 'desc',
      })),
    });

    await expect(selectEvaluationByLesson(db, 'l1.2')).resolves.toEqual({
      id: 'ev1.2',
      lessonId: 'l1.2',
      title: 'Evaluación',
      description: 'desc',
      questionCount: 10,
      exerciseCount: 5,
    });
    expect(String((calls.getFirstAsync.mock.calls as unknown[][])[0]?.[0])).toContain(
      'ORDER BY position, rowid LIMIT 1',
    );
  });

  it('selectEvaluationsByTopic ordena por posición editorial', async () => {
    const { db, calls } = makeDb({
      getAllAsync: jest.fn(async () => [
        {
          id: 'ev1',
          lesson_id: 'l1.1',
          title: 'Ev',
          description: 'd',
        },
      ]),
    });

    await selectEvaluationsByTopic(db, 't1', 'base');

    expect(String((calls.getAllAsync.mock.calls as unknown[][])[0]?.[0])).toContain(
      'ORDER BY e.position, e.rowid',
    );
    expect(calls.getAllAsync).toHaveBeenCalledWith(expect.any(String), 't1', 'base');
  });

  it('selectEvaluationByLesson filtra por grupo activo', async () => {
    const { db, calls } = makeDb();

    await selectEvaluationByLesson(db, 'g-lesson', 'class-demo');

    const [sql, ...params] = (calls.getFirstAsync.mock.calls as unknown[][])[0] ?? [];
    expect(String(sql)).toContain('OR group_id = ?');
    expect(params).toEqual(['g-lesson', 'class-demo']);
  });

  it('selectEvaluationById carga la evaluación y filtra por catálogo', async () => {
    const { db, calls } = makeDb({
      getFirstAsync: jest.fn(async () => ({
        id: 'demo-ev2',
        lesson_id: 'demo-l1.1',
        title: 'Evaluación dos',
        description: '',
      })),
    });

    await expect(selectEvaluationById(db, 'demo-ev2', 'demo')).resolves.toEqual({
      id: 'demo-ev2',
      lessonId: 'demo-l1.1',
      title: 'Evaluación dos',
      description: '',
      questionCount: 10,
      exerciseCount: 5,
    });
    expect(calls.getFirstAsync).toHaveBeenCalledWith(expect.stringContaining('l.catalog_id = ?'), 'demo-ev2', 'demo');
  });

  it('selectSelectedExercises usa la selección explícita ordenada', async () => {
    const { db, calls } = makeDb({
      getAllAsync: jest.fn(async () => [
        {
          id: 'demo-fill1',
          lesson_id: 'demo-l1.1',
          type: 'fill',
          prompt: 'Completa',
          instructions: '',
          correct_order: '[]',
          config: '{"sentences":["El {{requisito}}"],"bank":["requisito"]}',
          explanation: '',
        },
      ]),
    });

    const exercises = await selectSelectedExercises(db, 'demo-ev2');

    expect(exercises).toHaveLength(1);
    expect(exercises[0]?.id).toBe('demo-fill1');
    expect(String((calls.getAllAsync.mock.calls as unknown[][])[0]?.[0])).toContain(
      'ORDER BY e.position, e.id',
    );
  });

  it('selectEvaluationByLesson devuelve null sin fila', async () => {
    const { db } = makeDb();
    await expect(selectEvaluationByLesson(db, 'l1.2')).resolves.toBeNull();
  });

  it('selectQuestions parsea options y config', async () => {
    const { db } = makeDb({
      getAllAsync: jest.fn(async () => [
        {
          id: 'ev1.2-q1',
          evaluation_id: 'ev1.2',
          order_index: 0,
          type: 'mcq',
          config: '{}',
          prompt: '¿Qué es?',
          options: '["a","b"]',
          answer: 1,
          explanation: 'porque',
        },
      ]),
    });

    const questions = await selectQuestions(db, 'ev1.2');

    expect(questions[0]).toEqual({
      id: 'ev1.2-q1',
      evaluationId: 'ev1.2',
      orderIndex: 0,
      type: 'mcq',
      config: {},
      prompt: '¿Qué es?',
      options: ['a', 'b'],
      answer: 1,
      explanation: 'porque',
    });
  });

  it('selectQuestions tolera JSON inválido', async () => {
    const { db } = makeDb({
      getAllAsync: jest.fn(async () => [
        {
          id: 'q',
          evaluation_id: 'ev',
          order_index: 0,
          type: 'mcq',
          config: 'x',
          prompt: 'p',
          options: 'x',
          answer: 0,
          explanation: 'e',
        },
      ]),
    });

    const questions = await selectQuestions(db, 'ev');

    expect(questions[0]!.options).toEqual([]);
    expect(questions[0]!.config).toEqual({});
  });

  it('insertEvaluationResult redondea el score', async () => {
    const { db, calls } = makeDb();

    await insertEvaluationResult(db, 7, 'ev1.2', 66.6, 2, 3, '{"summary":{}}');

    expect(calls.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO evaluation_results'),
      7,
      'ev1.2',
      67,
      2,
      3,
      '{"summary":{}}',
      expect.any(String),
    );
  });

  it('selectRecentEvaluationResults mapea y limita', async () => {
    const { db, calls } = makeDb({
      getAllAsync: jest.fn(async () => [
        {
          id: 1,
          evaluation_id: 'ev1.2',
          score: 80,
          correct_count: 4,
          total_count: 5,
          created_at: '2026-01-01',
        },
      ]),
    });

    await expect(selectRecentEvaluationResults(db, 7, 5)).resolves.toEqual([
      {
        id: 1,
        evaluationId: 'ev1.2',
        score: 80,
        correctCount: 4,
        totalCount: 5,
        createdAt: '2026-01-01',
      },
    ]);
    expect(calls.getAllAsync).toHaveBeenCalledWith(expect.any(String), 7, 'base', 5);
  });

  it('selectRecentEvaluationResults sin límite no envía LIMIT', async () => {
    const { db, calls } = makeDb();

    await selectRecentEvaluationResults(db, 7, null);

    expect(calls.getAllAsync).toHaveBeenCalledWith(expect.not.stringContaining('LIMIT'), 7, 'base');
  });

  it('selectEvaluationResultById mapea el detalle guardado', async () => {
    const { db, calls } = makeDb({
      getFirstAsync: jest.fn(async () => ({
        id: 3,
        evaluation_id: 'ev1',
        score: 80,
        correct_count: 4,
        total_count: 5,
        detail: '{"summary":{"total":5}}',
        created_at: '2026-01-01',
      })),
    });

    await expect(selectEvaluationResultById(db, 7, 3)).resolves.toEqual({
      id: 3,
      evaluationId: 'ev1',
      score: 80,
      correctCount: 4,
      totalCount: 5,
      detail: '{"summary":{"total":5}}',
      createdAt: '2026-01-01',
    });
    expect(calls.getFirstAsync).toHaveBeenCalledWith(expect.any(String), 7, 3);
  });

  it('selectEvaluationBestScores devuelve el mejor score por evaluación', async () => {
    const { db, calls } = makeDb({
      getAllAsync: jest.fn(async () => [
        { evaluation_id: 'ev1', score: 90 },
        { evaluation_id: 'ev2', score: 40 },
      ]),
    });

    await expect(selectEvaluationBestScores(db, 7, 'demo')).resolves.toEqual({
      ev1: 90,
      ev2: 40,
    });
    expect(calls.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('GROUP BY'), 7, 'demo');
  });

  it('selectEvaluationScoresByLesson devuelve el mejor score por lección', async () => {
    const { db, calls } = makeDb({
      getAllAsync: jest.fn(async () => [
        { lesson_id: 'l1.2', score: 90 },
        { lesson_id: 'l1.3', score: null },
      ]),
    });

    await expect(selectEvaluationScoresByLesson(db, 7)).resolves.toEqual({
      'l1.2': 90,
      'l1.3': null,
    });
    expect(calls.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('MAX(er.score)'), 7);
  });

  it('selectEvaluationSummaries mapea con joins', async () => {
    const { db } = makeDb({
      getAllAsync: jest.fn(async () => [
        {
          id: 'ev1.2',
          lesson_id: 'l1.2',
          title: 'Ev',
          description: 'd',
          lesson_title: 'Lección',
          unit_number: 1,
        },
      ]),
    });

    await expect(selectEvaluationSummaries(db)).resolves.toEqual([
      {
        id: 'ev1.2',
        lessonId: 'l1.2',
        title: 'Ev',
        description: 'd',
        lessonTitle: 'Lección',
        unitNumber: 1,
      },
    ]);
  });
});
