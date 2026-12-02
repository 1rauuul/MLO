import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import { AnswerReview } from '@/shared/components/AnswerReview';
import { AppText } from '@/shared/components/AppText';
import { DisclosureRow } from '@/shared/components/DisclosureRow';
import {
  PerformanceBreakdown,
  type PerformanceRow,
} from '@/shared/components/PerformanceBreakdown';
import { ResultScoreCard } from '@/shared/components/ResultScoreCard';
import { useRevealElement } from '@/shared/components/Screen';
import type { ActivityType } from '@/shared/model/entities';
import { ACTIVITY_TYPE_LABELS as TYPE_LABELS } from '@/shared/utils/activityLabels';
import type { AttemptSummary } from '@/features/evaluations/viewmodel/analytics.logic';
import { recommendReview } from '@/features/evaluations/viewmodel/analytics.logic';
import type { AnswerFeedback } from '@/features/evaluations/viewmodel/evaluation.logic';
import { useTheme } from '@/shared/theme/ThemeProvider';

interface EvaluationSummaryViewProps {
  summary: AttemptSummary;
  review: AnswerFeedback[];
  children?: ReactNode;
}

/** Resumen compartido por el resultado en vivo y el detalle guardado de una evaluación. */
export function EvaluationSummaryView({
  summary,
  review,
  children,
}: EvaluationSummaryViewProps) {
  const { colors, radius } = useTheme();
  const [showReview, setShowReview] = useState(false);
  const reveal = useRevealElement();
  const reviewTarget = useRef<ViewInstance>(null);
  const recommendation = recommendReview(summary);
  const percent = summary.total === 0 ? 0 : Math.round((summary.correct / summary.total) * 100);
  const typeRows: PerformanceRow[] = Object.entries(summary.byType).map(([type, bucket]) => ({
    key: type,
    label: TYPE_LABELS[type as ActivityType] ?? type,
    percent: bucket.total === 0 ? 0 : (bucket.correct / bucket.total) * 100,
    detail: `${bucket.correct} de ${bucket.total}`,
    details: review
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.type === type)
      .map(({ item, index }) => ({
        key: item.questionId,
        label: `Reactivo ${index + 1}`,
        percent: item.correct ? 100 : 0,
        detail: item.correct ? 'Correcto' : 'Por revisar',
      })),
  }));

  useEffect(() => {
    if (showReview) reveal(reviewTarget, 'start');
  }, [showReview, reveal]);

  return (
    <View>
      <ResultScoreCard
        eyebrow="Puntaje final"
        percent={percent}
        title="Evaluación finalizada"
        detail={`${summary.correct} de ${summary.total} ${
          summary.total === 1 ? 'reactivo correcto' : 'reactivos correctos'
        }`}
      />
      <PerformanceBreakdown
        rows={typeRows}
        correct={summary.correct}
        incorrect={summary.total - summary.correct}
      />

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
              ? 'Recomendación: repasa la lección'
              : 'Recomendación: resuelve más ejercicios'}
          </AppText>
          <AppText variant="small">
            {recommendation === 'lesson'
              ? 'Los errores sugieren repasar el contenido del tema.'
              : 'Hay tipos de ejercicio con varios errores; resuélvelos en los ejercicios.'}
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
            ¡Buen resultado!
          </AppText>
          <AppText variant="small">Puedes continuar con el siguiente tema.</AppText>
        </View>
      )}

      {review.length > 0 ? (
        <View style={styles.disclosures}>
          <DisclosureRow
            label="Revisar respuestas"
            expanded={showReview}
            onPress={() => setShowReview(visible => !visible)}
            trailing={`${review.length} ${review.length === 1 ? 'reactivo' : 'reactivos'}`}
          />
        </View>
      ) : null}

      {children}

      {showReview && review.length > 0 ? (
        <View ref={reviewTarget} collapsable={false}>
          <AnswerReview items={review} showHeading={false} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  feedback: { borderWidth: 1, padding: 14, gap: 4, marginTop: 14 },
  disclosures: { marginTop: 16 },
});
