import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { Chevron } from '@/shared/components/Chevron';
import { useTheme } from '@/shared/theme/ThemeProvider';

export interface PerformanceDetailRow {
  key: string;
  label: string;
  percent: number;
  detail: string;
}

export interface PerformanceRow {
  key: string;
  label: string;
  percent: number;
  detail: string;
  details?: PerformanceDetailRow[];
}

interface PerformanceBreakdownProps {
  rows: PerformanceRow[];
  correct?: number;
  incorrect?: number;
}

function tone(percent: number, success: string, warning: string, danger: string): string {
  return percent >= 100 ? success : percent === 0 ? danger : warning;
}

/** Diagnóstico compartido por evaluación y práctica: aciertos y desempeño por tipo. */
export function PerformanceBreakdown({ rows, correct, incorrect }: PerformanceBreakdownProps) {
  const { colors, radius } = useTheme();
  const [expanded, setExpanded] = useState<string | null>(null);
  const split = correct !== undefined && incorrect !== undefined;

  if (!split && rows.length === 0) {
    return null;
  }

  return (
    <View style={styles.root}>
      {split ? (
        <View style={styles.split}>
          <View style={[styles.count, { backgroundColor: colors.card, borderColor: colors.line, borderRadius: radius.control }]}>
            <AppText variant="title" color={colors.success} center>
              {correct}
            </AppText>
            <AppText variant="small" center>
              Correctos
            </AppText>
          </View>
          <View style={[styles.count, { backgroundColor: colors.card, borderColor: colors.line, borderRadius: radius.control }]}>
            <AppText variant="title" color={colors.danger} center>
              {incorrect}
            </AppText>
            <AppText variant="small" center>
              Incorrectos
            </AppText>
          </View>
        </View>
      ) : null}

      {rows.length > 0 ? (
        <>
          <AppText variant="heading" style={styles.heading}>
            Desempeño por tipo
          </AppText>
          <View style={styles.list}>
            {rows.map(row => {
              const percent = Math.max(0, Math.min(100, Math.round(row.percent)));
              const color = tone(percent, colors.success, colors.warning, colors.danger);
              const details = row.details ?? [];
              const open = expanded === row.key;
              const body = (
                <>
                  <View style={styles.rowHeader}>
                    <AppText weight="600" style={styles.flex}>
                      {row.label}
                    </AppText>
                    <AppText color={color} weight="700">
                      {`${percent}%`}
                    </AppText>
                    {details.length > 0 ? (
                      <Chevron direction={open ? 'up' : 'down'} size={16} color={colors.muted} />
                    ) : null}
                  </View>
                  <View
                    accessibilityRole="progressbar"
                    accessibilityLabel={`${row.label}: ${percent}%`}
                    accessibilityValue={{ min: 0, max: 100, now: percent }}
                    style={[styles.track, { backgroundColor: colors.soft }]}>
                    <View style={[styles.value, { width: `${percent}%`, backgroundColor: color }]} />
                  </View>
                  <AppText variant="small">{row.detail}</AppText>
                  {open ? (
                    <View style={[styles.details, { borderLeftColor: colors.line }]}>
                      {details.map(detail => {
                        const detailPercent = Math.max(0, Math.min(100, Math.round(detail.percent)));
                        return (
                          <View key={detail.key} style={styles.detailRow}>
                            <AppText variant="small" style={styles.flex}>
                              {detail.label}
                            </AppText>
                            <AppText variant="small">{detail.detail}</AppText>
                            <AppText
                              variant="small"
                              weight="700"
                              color={tone(detailPercent, colors.success, colors.warning, colors.danger)}>
                              {`${detailPercent}%`}
                            </AppText>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </>
              );

              return details.length > 0 ? (
                <Pressable
                  key={row.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${row.label}: ${percent}%`}
                  accessibilityState={{ expanded: open }}
                  onPress={() => setExpanded(open ? null : row.key)}
                  style={styles.row}>
                  {body}
                </Pressable>
              ) : (
                <View key={row.key} style={styles.row}>
                  {body}
                </View>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14, marginTop: 16 },
  split: { flexDirection: 'row', gap: 12 },
  count: { flex: 1, borderWidth: 1, padding: 14, gap: 2 },
  heading: { marginTop: 4 },
  list: { gap: 14 },
  row: { gap: 6 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1, minWidth: 0 },
  track: { height: 6, borderRadius: 999, overflow: 'hidden' },
  value: { height: '100%', borderRadius: 999 },
  details: { gap: 4, marginTop: 4, paddingLeft: 10, borderLeftWidth: 2 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
