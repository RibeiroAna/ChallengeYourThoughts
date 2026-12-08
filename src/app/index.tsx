import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '../components/Button';
import { Mascot } from '../components/Mascot';
import { ThoughtCard } from '../components/ThoughtCard';
import { useHeaderInset } from '../components/useHeaderInset';
import { isOnboardingDone } from '../db/settings';
import { deleteThought, listThoughts, type Thought } from '../db/thoughts';
import { spacing, useColors } from '../theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const inset = useHeaderInset();
  const [thoughts, setThoughts] = useState<Thought[]>([]);

  useFocusEffect(
    useCallback(() => {
      setThoughts(listThoughts());
    }, []),
  );

  if (!isOnboardingDone()) return <Redirect href="/onboarding" />;

  const confirmDelete = (thought: Thought) =>
    Alert.alert(t('detail.deleteTitle'), t('detail.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteThought(thought.id);
          setThoughts(listThoughts());
        },
      },
    ]);

  return (
    <View
      onLayout={inset.onLayout}
      style={[styles.screen, { backgroundColor: colors.background, paddingTop: inset.paddingTop }]}
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.settings')}
              onPress={() => router.push('/settings')}
              hitSlop={12}
            >
              <Ionicons name="settings-outline" size={24} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={thoughts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.list, thoughts.length === 0 && styles.emptyList]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Mascot variant="idle" size={200} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('home.emptyTitle')}</Text>
            <Text style={[styles.emptyBody, { color: colors.textMuted }]}>{t('home.emptyBody')}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ThoughtCard
            thought={item}
            onOpen={() => router.push({ pathname: '/thought/[id]', params: { id: String(item.id) } })}
            onDelete={() => confirmDelete(item)}
          />
        )}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button title={t('home.newThought')} onPress={() => router.push('/thought/new')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm },
  emptyList: { flexGrow: 1, justifyContent: 'center' },
  empty: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  emptyTitle: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
  emptyBody: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  footer: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
});
