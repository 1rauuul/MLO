import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { Chevron } from '@/shared/components/Chevron';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { Screen } from '@/shared/components/Screen';
import { SectionHeading } from '@/shared/components/SectionHeading';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { accentForUnit } from '@/shared/theme/tokens';
import { TOPIC_PASS_SCORE } from '@/features/modules/model/completion.logic';
import { useEvaluationsCatalog } from '@/features/evaluations/viewmodel/useEvaluationsCatalog';
import { useRecentResults } from '@/features/profile/viewmodel/useRecentResults';

export default function EvaluationsScreen() {
  const { colors, radius } = useTheme();
  const { summaries, bestScores, isLoading, error } = useEvaluationsCatalog();
  const { results, refresh: refreshResults, isLoading: resultsLoading, error: resultsError } =
    useRecentResults(null);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      void refreshResults();
    }, [refreshResults]),
  );

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.topHeader}>
        <View style={styles.flex}>
          <AppText variant="eyebrow">Evaluación formativa</AppText>
          <AppText variant="title">Comprobaciones</AppText>
        </View>
      </View>

      <SectionHeading
        eyebrow="Disponibles"
        title="Tus evaluaciones"
        trailing={String(summaries.length).padStart(2, '0')}
      />
      {isLoading ? (
        <EmptyState loading title="Cargando" message="Preparando tus evaluaciones." />
      ) : error ? (
        <EmptyState title="No se pudo cargar" message={error} />
      ) : summaries.length === 0 ? (
        <EmptyState title="Sin evaluaciones" message="Aún no hay comprobaciones disponibles." />
      ) : (
        <View style={styles.list}>
          {summaries.map(item => {
            const approved = (bestScores[item.id] ?? 0) >= TOPIC_PASS_SCORE;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir evaluación ${item.title}`}
                onPress={() =>
                  router.push({
                    pathname: '/(app)/(evaluations)/evaluacion',
                    params: { lesson: item.lessonId },
                  })
                }
                style={[
                  styles.historyItem,
                  { backgroundColor: colors.card, borderColor: colors.line, borderRadius: radius.control },
                ]}>
                <View style={[styles.historyMark, { backgroundColor: colors.soft }]}>
                  <Icon
                    name="check"
                    size={16}
                    color={approved ? colors.success : accentForUnit('violet')}
                    strokeWidth={2.5}
                  />
                </View>
                <View style={styles.flex}>
                  <View style={styles.titleRow}>
                    <AppText weight="600">{item.title}</AppText>
                    {approved ? (
                      <View style={[styles.badge, { backgroundColor: colors.soft }]}>
                        <AppText variant="small" weight="700" color={colors.success}>
                          Aprobada
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="small">
                    {`Unidad ${String(item.unitNumber).padStart(2, '0')} · ${item.lessonTitle}`}
                  </AppText>
                </View>
                <Chevron direction="right" size={16} color={colors.muted} strokeWidth={2.2} />
              </Pressable>
            );
          })}
        </View>
      )}

      <SectionHeading eyebrow="Recientes" title="Resultados" />
      {resultsLoading ? (
        <EmptyState loading title="Cargando" message="Preparando tus resultados." />
      ) : resultsError ? (
        <EmptyState title="No se pudo cargar" message={resultsError} />
      ) : results.length === 0 ? (
        <EmptyState
          title="Sin resultados todavía"
          message="Completa una evaluación y aquí verás tu puntuación."
        />
      ) : (
        <View style={styles.list}>
          {results.map(result => {
            const title =
              summaries.find(item => item.id === result.evaluationId)?.title ?? 'Evaluación';
            const color =
              result.score >= 80
                ? colors.success
                : result.score >= 60
                  ? colors.warning
                  : colors.danger;
            return (
              <Pressable
                key={result.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir resultado de ${title}, ${result.score}%`}
                onPress={() =>
                  router.push(
                    `/(app)/(evaluations)/evaluaciones/resultado/${result.id}` as Href,
                  )
                }
                style={({ pressed }) => [
                  styles.historyItem,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.line,
                    borderRadius: radius.control,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <View style={[styles.score, { backgroundColor: colors.soft }]}>
                  <AppText weight="700" color={color}>
                    {`${result.score}%`}
                  </AppText>
                </View>
                <View style={styles.flex}>
                  <AppText weight="600">{title}</AppText>
                  <AppText variant="small">
                    {new Date(result.createdAt).toLocaleDateString('es-ES')}
                  </AppText>
                </View>
                <Chevron direction="right" size={16} color={colors.muted} strokeWidth={2.2} />
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  flex: { flex: 1 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  list: { gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  historyMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  score: {
    minWidth: 54,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
