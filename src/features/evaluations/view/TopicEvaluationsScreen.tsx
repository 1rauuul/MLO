import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { Chevron } from '@/shared/components/Chevron';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { useCourses } from '@/features/modules/viewmodel/useCourses';
import { useLessonHub } from '@/features/modules/viewmodel/useLessonHub';

export default function TopicEvaluationsScreen() {
  const { id, catalog } = useLocalSearchParams<{ id: string; catalog?: string }>();
  const { activeCatalogId } = useCourses();
  const catalogId = catalog ?? activeCatalogId;
  const { topic, evaluations, isLoading, error, refresh } = useLessonHub(id ?? null, catalogId);
  const router = useRouter();
  const { colors, radius } = useTheme();

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const goBack = () => {
    if (!id) {
      router.back();
      return;
    }
    router.dismissTo({
      pathname: '/tema/[id]',
      params: { id, ...(catalog ? { catalog } : {}) },
    });
  };

  const header = (
    <ScreenHeader onBack={goBack} eyebrow={topic?.title ?? 'Evaluación'} title="Evaluaciones" />
  );

  if (isLoading) {
    return (
      <Screen>
        {header}
        <EmptyState loading title="Cargando" message="Preparando las evaluaciones." />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        {header}
        <EmptyState title="No se pudo cargar" message={error} />
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      {evaluations.length === 0 ? (
        <EmptyState title="Sin evaluaciones" message="Este subtema aún no tiene evaluaciones." />
      ) : (
        <View style={styles.list}>
          {evaluations.map(evaluation => (
            <Pressable
              key={evaluation.id}
              accessibilityRole="button"
              accessibilityLabel={`Abrir evaluación ${evaluation.title}`}
              onPress={() =>
                router.push({
                  pathname: '/evaluacion',
                  params: {
                    lesson: evaluation.lessonId,
                    evaluationId: evaluation.id,
                    ...(catalogId ? { catalog: catalogId } : {}),
                  },
                })
              }
              style={[
                styles.row,
                { backgroundColor: colors.card, borderColor: colors.line, borderRadius: radius.control },
              ]}>
              <View style={[styles.mark, { backgroundColor: colors.soft }]}>
                <Icon name="eval" size={18} color={colors.primary} strokeWidth={2.2} />
              </View>
              <View style={styles.flex}>
                <AppText weight="600">{evaluation.title}</AppText>
                {evaluation.description ? (
                  <AppText variant="small">{evaluation.description}</AppText>
                ) : null}
              </View>
              <Chevron direction="right" size={16} color={colors.muted} strokeWidth={2.2} />
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  list: { gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
