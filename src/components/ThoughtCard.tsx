import { useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import type { Thought } from '../db/thoughts';
import { radius, spacing, useColors } from '../theme';
import { StatusBadge } from './StatusBadge';

/** Width of the delete action revealed by swiping left. */
const ACTION_WIDTH = 96;

/** Horizontal swipe that reveals the delete action, snapping fully open or closed. */
function createSwipe() {
  const translateX = new Animated.Value(0);
  let open = false;

  const snap = (toOpen: boolean) => {
    open = toOpen;
    Animated.spring(translateX, { toValue: toOpen ? -ACTION_WIDTH : 0, useNativeDriver: true, bounciness: 0 }).start();
  };

  const { panHandlers } = PanResponder.create({
    // Capture so the swipe wins over the card's press handling, but only for clearly horizontal moves.
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => {
      const start = open ? -ACTION_WIDTH : 0;
      translateX.setValue(Math.min(0, Math.max(-ACTION_WIDTH * 1.5, start + g.dx)));
    },
    onPanResponderRelease: (_, g) => {
      const start = open ? -ACTION_WIDTH : 0;
      snap(start + g.dx < -ACTION_WIDTH / 2 || g.vx < -0.5);
    },
    onPanResponderTerminate: () => snap(open),
  });

  return { translateX, panHandlers, snap, isOpen: () => open };
}

interface Props {
  thought: Thought;
  onOpen: () => void;
  onDelete: () => void;
}

/**
 * A thought in the list. A challenged thought shows its alternative thought; touching and holding
 * shows the original. Swiping left reveals a delete button.
 */
export function ThoughtCard({ thought, onOpen, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  const colors = useColors();
  const [holding, setHolding] = useState(false);
  const [swipe] = useState(createSwipe);

  const alternative = thought.status === 'challenged' ? thought.alternativeThought?.trim() : '';
  const original = thought.text.trim() || t('home.untitled');
  const showOriginal = !alternative || holding;
  const belief =
    thought.finalBelief != null
      ? t('home.beliefChange', { before: thought.initialBelief, after: thought.finalBelief })
      : t('home.belief', { value: thought.initialBelief });
  const date = new Date(thought.createdAt).toLocaleDateString(i18n.language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const accessibilityLabel = [
    alternative ? `${t('detail.alternative')}: ${alternative}` : original,
    alternative ? `${t('home.original')}: ${original}` : null,
    t(`status.${thought.status}`),
    belief,
    date,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View style={styles.container}>
      {/* Hidden until swiping starts, so it can't show around the card's rounded corners. Screen readers use the card's delete action instead. */}
      <Animated.View
        style={[
          styles.actionBackground,
          {
            backgroundColor: colors.danger,
            opacity: swipe.translateX.interpolate({ inputRange: [-20, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
          },
        ]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Pressable
          onPress={() => {
            swipe.snap(false);
            onDelete();
          }}
          style={styles.action}
        >
          <Ionicons name="trash-outline" size={22} color={colors.surface} />
          <Text style={[styles.actionText, { color: colors.surface }]}>{t('common.delete')}</Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: swipe.translateX }] }} {...swipe.panHandlers}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityActions={[{ name: 'delete', label: t('common.delete') }]}
          onAccessibilityAction={(event) => event.nativeEvent.actionName === 'delete' && onDelete()}
          onPress={() => (swipe.isOpen() ? swipe.snap(false) : onOpen())}
          onLongPress={alternative ? () => setHolding(true) : undefined}
          onPressOut={() => setHolding(false)}
          delayLongPress={250}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed && !holding ? 0.8 : 1 },
          ]}
        >
          {alternative ? (
            <Text style={[styles.label, { color: showOriginal ? colors.textMuted : colors.primary }]}>
              {showOriginal ? t('home.original') : t('detail.alternative')}
            </Text>
          ) : null}
          <Text style={[styles.cardText, { color: colors.text }]} numberOfLines={3}>
            {showOriginal ? original : alternative}
          </Text>
          <View style={styles.cardMeta}>
            <StatusBadge status={thought.status} />
            <Text style={[styles.meta, { color: colors.textMuted }]}>{belief}</Text>
            <Text style={[styles.meta, styles.date, { color: colors.textMuted }]}>{date}</Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: radius.md, overflow: 'hidden' },
  actionBackground: { ...StyleSheet.absoluteFill, alignItems: 'flex-end' },
  action: { flex: 1, width: ACTION_WIDTH, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  actionText: { fontSize: 14, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, fontWeight: '600' },
  cardText: { fontSize: 16, lineHeight: 22 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  meta: { fontSize: 14, fontVariant: ['tabular-nums'] },
  date: { marginLeft: 'auto' },
});
