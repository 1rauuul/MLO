import type { SQLiteDatabase } from 'expo-sqlite';

import type { PracticeResult } from '@/shared/model/entities';

interface PracticeResultRow {
  id: number;
  lesson_id: string;
  score: number;
  correct_count: number;
  total_count: number;
  detail: string;
  created_at: string;
}

export interface PracticeResultDetail extends PracticeResult {
  detail: string;
}

function mapResult(row: PracticeResultRow): PracticeResult {
  return {
    id: row.id,
    lessonId: row.lesson_id,
    score: row.score,
    correctCount: row.correct_count,
    totalCount: row.total_count,
    createdAt: row.created_at,
  };
}

export async function insertPracticeResult(
  db: SQLiteDatabase,
  accountId: number,
  lessonId: string,
  score: number,
  correctCount: number,
  totalCount: number,
  detail: string,
): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO practice_results
       (account_id, lesson_id, score, correct_count, total_count, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    accountId,
    lessonId,
    score,
    correctCount,
    totalCount,
    detail,
    new Date().toISOString(),
  );
  return result.lastInsertRowId;
}

export async function selectPracticeResultsByLesson(
  db: SQLiteDatabase,
  accountId: number,
  lessonId: string,
): Promise<PracticeResult[]> {
  const rows = await db.getAllAsync<PracticeResultRow>(
    `SELECT id, lesson_id, score, correct_count, total_count, detail, created_at
       FROM practice_results
      WHERE account_id = ? AND lesson_id = ?
      ORDER BY id DESC`,
    accountId,
    lessonId,
  );
  return rows.map(mapResult);
}

export async function selectPracticeResultById(
  db: SQLiteDatabase,
  accountId: number,
  id: number,
): Promise<PracticeResultDetail | null> {
  const row = await db.getFirstAsync<PracticeResultRow>(
    `SELECT id, lesson_id, score, correct_count, total_count, detail, created_at
       FROM practice_results
      WHERE account_id = ? AND id = ?`,
    accountId,
    id,
  );
  return row ? { ...mapResult(row), detail: row.detail } : null;
}
