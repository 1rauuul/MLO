import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import { AnswerReview } from '@/shared/components/AnswerReview';
import { AppText } from '@/shared/components/AppText';
import { PrimaryButton, SecondaryButton } from '@/shared/components/Buttons';
import { DisclosureRow } from '@/shared/components/DisclosureRow';
import {
  PerformanceBreakdown,
  type PerformanceRow,
} from '@/shared/components/PerformanceBreakdown';
import { ResultScoreCard } from '@/shared/components/ResultScoreCard';
import { useRevealElement } from '@/shared/components/Screen';
import type { ActivityType } from '@/shared/model/entities';
import { TOPIC_LABELS } from '@/shared/services/content/topics';
import { ACTIVITY_TYPE_LABELS as TYPE_LABELS } from '@/shared/utils/activityLabels';
import { recommendReview, weakTopics } from '@/features/evaluations/viewmodel/analytics.logic';
import type { AnswerFeedback } from '@/features/evaluations/viewmodel/evaluation.logic';
import type { PracticeSummary } from '@/features/exercises/viewmodel/usePracticeEngine';
import { useTheme } from '@/shared/theme/ThemeProvider';

export function formatPoints(value: number): string {
  return Number(value.toFixed(1)).toString();
}

interface PracticeSummaryViewProps {
  summary: PracticeSummary;
  review: AnswerFeedback[];
  onGoLesson?: () => void;
  onGoEvaluation?: () => void;
}

/** Resumen compartido por el runner de práctica y el detalle de un sorteo guardado. */
export function PracticeSummaryView({
  summary,
  review,
  onGoLesson,
  onGoEvaluation,
}: PracticeSummaryViewProps) {
  const { colors, radius, spacing } = useTheme();
  const [showReview, setShowReview] = useState(false);
  const reveal = useRevealElement();
  const reviewTarget = useRef<ViewInstance>(null);
  const recommendation = recommendReview(summary);
  const topics = weakTopics(summary);
  const percent = Math.round(summary.accuracy * 100);
  const typeRows: PerformanceRow[] = Object.entries(summary.byType).map(([type, bucket]) => ({
    key: type,
    label: TYPE_LABELS[type as ActivityType] ?? type,
    percent: bucket.total === 0 ? 0 : (bucket.correct / bucket.total) * 100,
    detail: `${formatPoints(bucket.total)} ${bucket.total === 1 ? 'actividad' : 'actividades'}`,
    details: summary.byQuestion
      .filter(question => question.type === type)
      .map(question => ({
        key: question.exerciseId,
        label: `Ejercicio ${question.index + 1}`,
        percent: question.total === 0 ? 0 : (question.correct / question.total) * 100,
        detail: `${formatPoints(question.correct)} de ${formatPoints(question.total)}`,
      })),
  }));
  const hasActions = Boolean(onGoLesson || onGoEvaluation);
  const lessonPrimary = recommendation === 'lesson' && Boolean(onGoLesson);

  const toggleReview = () => {
    setShowReview(visible => !visible);
  };

  useEffect(() => {
    if (showReview) reveal(reviewTarget, 'start');
  }, [showReview, reveal]);

  return (
    <View style={styles.root}>
      <ResultScoreCard
        eyebrow="Puntaje de ejercicios"
        percent={percent}
        title="Ejercicios finalizados"
        detail={`${formatPoints(summary.correct)} de ${formatPoints(summary.total)} puntos`}
      />
      <PerformanceBreakdown rows={typeRows} />

      {topics.length > 0 ? (
        <>
          <AppText variant="eyebrow" style={{ marginTop: spacing.lg }}>
            Temas a reforzar
          </AppText>
          <View style={styles.topicList}>
            {topics.map(topic => (
              <AppText key={topic} variant="small">
                {TOPIC_LABELS[topic] ?? topic}
              </AppText>
            ))}
          </View>
        </>
      ) : null}

      {recommendation !== 'none' ? (
        <View
          style={[
            styles.feedback,
            {
              borderColor: colors.warning,
              backgroundColor: colors.card,
              borderRadius: radius.control,
            },
          ]}>
          <AppText color={colors.warning} weight="700">
            {recommendation === 'lesson'
              ? 'Te conviene repasar la lección'
              : 'Te conviene resolver más ejercicios'}
          </AppText>
          <AppText variant="small">
            {recommendation === 'lesson'
              ? 'Detectamos varios errores: vuelve al contenido del tema antes de continuar.'
              : 'Hay un tipo de ejercicio con varios errores; refuerza ese tipo.'}
          </AppText>
        </View>
      ) : (
        <View
          style={[
            styles.feedback,
            {
              borderColor: colors.success,
              backgroundColor: colors.card,
              borderRadius: radius.control,
            },
          ]}>
          <AppText color={colors.success} weight="700">
            Buen desempeño
          </AppText>
          <AppText variant="small">Puedes continuar con la evaluación del tema.</AppText>
        </View>
      )}

      {review.length > 0 ? (
        <View style={styles.disclosures}>
          <DisclosureRow
            label="Revisar respuestas"
            expanded={showReview}
            onPress={toggleReview}
            trailing={`${review.length} ${review.length === 1 ? 'ejercicio' : 'ejercicios'}`}
          />
        </View>
      ) : null}

      {hasActions ? (
        <View style={styles.actions}>
          {onGoLesson ? (
            lessonPrimary ? (
              <PrimaryButton
                label="Repasar"
                accessibilityLabel="Repasar la lección"
                onPress={onGoLesson}
                style={styles.action}
              />
            ) : (
              <SecondaryButton
                label="Repasar"
                accessibilityLabel="Repasar la lección"
                onPress={onGoLesson}
                style={styles.action}
              />
            )
          ) : null}
          {onGoEvaluation ? (
            lessonPrimary ? (
              <SecondaryButton
                label="Ir a la evaluación"
                onPress={onGoEvaluation}
                style={styles.action}
              />
            ) : (
              <PrimaryButton
                label="Ir a la evaluación"
                onPress={onGoEvaluation}
                style={styles.action}
              />
            )
          ) : null}
        </View>
      ) : null}

      {showReview && review.length > 0 ? (
        <View ref={reviewTarget} collapsable={false}>
          <AnswerReview items={review} showHeading={false} itemNoun="Ejercicio" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  topicList: { gap: 4, marginTop: 8 },
  feedback: { borderWidth: 1, padding: 14, gap: 4, marginTop: 14 },
  disclosures: { marginTop: 16 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  action: { flex: 1 },
});
