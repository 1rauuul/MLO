import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { PrimaryButton } from '@/shared/components/Buttons';
import { Chevron } from '@/shared/components/Chevron';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { SectionHeading } from '@/shared/components/SectionHeading';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { topicCodeOf } from '@/shared/utils/lessonCode';
import { useLessonCatalogId } from '@/features/classes/viewmodel/useActiveGroup';
import { useLessonContent } from '@/features/modules/viewmodel/useLessonContent';
import { usePracticeHistory } from '@/features/exercises/viewmodel/usePracticeResults';

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('es-ES');
}

export default function PracticeHistoryScreen() {
  const { lesson: lessonParam } = useLocalSearchParams<{ lesson?: string }>();
  const { lesson } = useLessonContent(lessonParam ?? null);
  const lessonCatalogId = useLessonCatalogId(lessonParam ?? null);
  const { results, isLoading, error, refresh } = usePracticeHistory(lessonParam ?? null);
  const router = useRouter();
  const { colors, radius } = useTheme();

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const goBack = () => {
    const hubId = lesson?.topicId ?? lessonParam;
    if (hubId) {
      router.dismissTo({
        pathname: '/tema/[id]',
        params: {
          id: hubId,
          ...(lesson ? { catalog: lessonCatalogId } : {}),
        },
      });
      return;
    }
    router.back();
  };

  const goNew = () => {
    if (lessonParam) {
      router.push({ pathname: '/ejercicios', params: { lesson: lessonParam } });
    }
  };

  const header = (
    <ScreenHeader
      onBack={goBack}
      eyebrow={lesson ? `Tema ${topicCodeOf(lesson.code)}` : 'Ejercicios'}
      title="Ejercicios"
    />
  );

  if (isLoading) {
    return (
      <Screen>
        {header}
        <EmptyState loading title="Cargando" message="Preparando el historial de práctica." />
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
    <Screen scroll={false}>
      {header}
      <SectionHeading title="Ejercicios" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}>
        {results.length === 0 ? (
          <EmptyState
            title="Sin intentos todavía"
            message="Completa una práctica y aquí verás su calificación."
          />
        ) : (
          results.map((result, index) => {
            const attempt = results.length - index;
            const color =
              result.score >= 80
                ? colors.success
                : result.score >= 60
                  ? colors.warning
                  : colors.danger;
            const date = formatDate(result.createdAt);
            return (
              <Pressable
                key={result.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir calificación del intento ${attempt}, ${result.score}%`}
                onPress={() =>
                  router.push(`/ejercicios/resultado/${result.id}` as Href)
                }
                style={({ pressed }) => [
                  styles.row,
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
                  <AppText weight="600">{`Calificación intento ${attempt}`}</AppText>
                  <AppText variant="small">{date}</AppText>
                </View>
                <Chevron direction="right" size={16} color={colors.muted} strokeWidth={2.2} />
              </Pressable>
            );
          })
        )}
      </ScrollView>
      <View style={styles.action}>
        <PrimaryButton label="Nueva ronda" onPress={goNew} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  list: { gap: 12, marginTop: 12, paddingBottom: 12 },
  action: { marginTop: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  score: {
    minWidth: 54,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
