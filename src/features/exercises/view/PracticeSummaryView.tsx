import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnswerReview } from '@/shared/components/AnswerReview';
import { AppText } from '@/shared/components/AppText';
import { PrimaryButton, SecondaryButton } from '@/shared/components/Buttons';
import { DisclosureRow } from '@/shared/components/DisclosureRow';
import {
  PerformanceBreakdown,
  type PerformanceRow,
} from '@/shared/components/PerformanceBreakdown';
import { ResultScoreCard } from '@/shared/components/ResultScoreCard';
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
  onGoHistory?: () => void;
  onGoTopic?: () => void;
}

/** Resumen compartido por el runner de práctica y el detalle de un sorteo guardado. */
export function PracticeSummaryView({
  summary,
  review,
  onGoLesson,
  onGoEvaluation,
  onGoHistory,
  onGoTopic,
}: PracticeSummaryViewProps) {
  const { colors, radius, spacing } = useTheme();
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const recommendation = recommendReview(summary);
  const topics = weakTopics(summary);
  const percent = Math.round(summary.accuracy * 100);
  const colorFor = (fraction: number) =>
    fraction === 1 ? colors.success : fraction === 0 ? colors.danger : colors.warning;
  const typeRows: PerformanceRow[] = Object.entries(summary.byType).map(([type, bucket]) => ({
    key: type,
    label: TYPE_LABELS[type as ActivityType] ?? type,
    percent: bucket.total === 0 ? 0 : (bucket.correct / bucket.total) * 100,
    detail: `${formatPoints(bucket.total)} ${bucket.total === 1 ? 'actividad' : 'actividades'}`,
  }));
  const hasActions = Boolean(onGoLesson || onGoEvaluation || onGoHistory || onGoTopic);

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

      <View style={styles.disclosures}>
        <DisclosureRow
          label="Ver desglose completo"
          expanded={showBreakdown}
          onPress={() => setShowBreakdown(visible => !visible)}
        />
        {review.length > 0 ? (
          <DisclosureRow
            label="Revisar respuestas"
            expanded={showReview}
            onPress={() => setShowReview(visible => !visible)}
            trailing={`${review.length} reactivos`}
          />
        ) : null}
      </View>

      {hasActions ? (
        <View style={styles.actions}>
          {recommendation === 'lesson' && onGoLesson ? (
            <PrimaryButton label="Repasar la lección" onPress={onGoLesson} />
          ) : null}
          {onGoEvaluation ? (
            recommendation === 'lesson' ? (
              <SecondaryButton label="Ir a la evaluación" onPress={onGoEvaluation} />
            ) : (
              <PrimaryButton label="Ir a la evaluación" onPress={onGoEvaluation} />
            )
          ) : null}
          {onGoHistory ? (
            <SecondaryButton label="Ver historial" onPress={onGoHistory} />
          ) : null}
          {onGoTopic ? (
            <SecondaryButton label="Volver al subtema" onPress={onGoTopic} />
          ) : null}
        </View>
      ) : null}

      {showBreakdown ? (
        <>
          <AppText variant="eyebrow" style={{ marginTop: spacing.lg }}>
            Desglose por pregunta
          </AppText>
          <View style={styles.list}>
            {summary.byQuestion.map(question => {
              const fraction = question.total === 0 ? 0 : question.correct / question.total;
              return (
                <View
                  key={question.exerciseId}
                  style={[
                    styles.row,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.line,
                      borderRadius: radius.control,
                    },
                  ]}>
                  <View style={styles.flex}>
                    <AppText weight="600">{`Pregunta ${question.index + 1}`}</AppText>
                    <AppText variant="small">
                      {`${TYPE_LABELS[question.type] ?? question.type} · ${formatPoints(question.correct)} de ${formatPoints(question.total)}`}
                    </AppText>
                  </View>
                  <AppText color={colorFor(fraction)} weight="700">
                    {`${Math.round(fraction * 100)}%`}
                  </AppText>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {showReview && review.length > 0 ? (
        <AnswerReview items={review} showHeading={false} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  flex: { flex: 1 },
  topicList: { gap: 4, marginTop: 8 },
  feedback: { borderWidth: 1, padding: 14, gap: 4, marginTop: 14 },
  disclosures: { gap: 10, marginTop: 16 },
  actions: { gap: 8, marginTop: 8 },
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1 },
});
