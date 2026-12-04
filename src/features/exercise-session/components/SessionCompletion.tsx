import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { SessionScreen } from '@/features/exercise-session/components/SessionScreen';
import { useTheme } from '@/providers/theme-provider';

export type SessionActivitySaveState = 'idle' | 'saving' | 'saved' | 'error' | 'empty';

type SessionCompletionProps = {
  completedExerciseCount: number;
  elapsedSeconds: number;
  activeElapsedSeconds: number;
  caloriesBurned: number | null;
  saveState: SessionActivitySaveState;
  onRetry: () => void;
  onReturn: () => void;
};

function formatElapsedTime(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function SessionCompletion({
  completedExerciseCount,
  elapsedSeconds,
  activeElapsedSeconds,
  caloriesBurned,
  saveState,
  onRetry,
  onReturn,
}: SessionCompletionProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(0.65);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 120 });
    opacity.value = withTiming(1, { duration: 450, easing: Easing.out(Easing.ease) });
    translateY.value = withSequence(
      withTiming(-4, { duration: 320, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 260, easing: Easing.inOut(Easing.ease) }),
    );
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [opacity, scale, translateY]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  const isSaving = saveState === 'idle' || saveState === 'saving';
  const rows: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { label: 'Bu seansta tamamlanan hareket', value: String(completedExerciseCount), icon: 'checkmark-circle-outline' },
    { label: 'Toplam seans süresi', value: formatElapsedTime(elapsedSeconds), icon: 'time-outline' },
    { label: 'Aktif egzersiz süresi', value: formatElapsedTime(activeElapsedSeconds), icon: 'fitness-outline' },
    { label: 'Tahmini yakılan kalori', value: saveState === 'saved' ? (caloriesBurned === null ? 'Hesaplanamadı' : `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(caloriesBurned)} kcal`) : '—', icon: 'flame-outline' },
    { label: 'Program ilerlemesi', value: '%100', icon: 'trending-up-outline' },
  ];

  return (
    <SessionScreen>
      <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 16 }}>
        <View className="items-center">
          <View className="items-center justify-center">
            <View className="absolute h-40 w-40 rounded-full" style={{ backgroundColor: colors.primary, opacity: 0.06 }} />
            <View className="absolute h-28 w-28 rounded-full" style={{ backgroundColor: colors.primary, opacity: 0.1 }} />
            <Animated.View style={iconAnimatedStyle} className="h-24 w-24 items-center justify-center rounded-full bg-surface">
              <Ionicons name="checkmark" size={52} color={colors.primary} />
            </Animated.View>
          </View>
          <View className="mt-xl">
            <Typography variant="h1" className="text-center">Seans Tamamlandı</Typography>
          </View>
          <Typography variant="body" tone="muted" className="mt-xs text-center">Harika iş. Bugünkü pratiğini başarıyla tamamladın.</Typography>
        </View>
        <View className="mt-xl w-full">
          <Card variant="outlined" padding="lg">
            <View className="gap-md">
              {rows.map((row, index) => (
                <View key={row.label} className="gap-md">
                  {index > 0 ? <View className="h-px bg-border" /> : null}
                  <View className="flex-row items-center justify-between gap-sm">
                    <View className="flex-1 flex-row items-center gap-sm">
                      <Ionicons name={row.icon} size={22} color={colors.primary} />
                      <View className="flex-1"><Typography variant="body" tone="muted">{row.label}</Typography></View>
                    </View>
                    <Typography variant="label">{row.value}</Typography>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        </View>
        <View className="mt-lg gap-sm">
          {isSaving ? <ActivityIndicator color={colors.primary} /> : null}
          <Typography variant="body" tone="muted" className="text-center">
            {isSaving ? 'Aktivite kaydediliyor...' : saveState === 'saved' ? 'Aktiviten takip ekranına kaydedildi.' : saveState === 'empty' ? 'Kaydedilecek aktif egzersiz süresi yok.' : 'Program tamamlandı ancak aktivite kaydedilemedi. Tekrar deneyebilirsin.'}
          </Typography>
          {saveState === 'saved' && caloriesBurned === null ? <Typography variant="caption" tone="muted" className="text-center">Kalori tahmini için gerekli kilo veya MET bilgisi bulunamadı.</Typography> : null}
          {saveState === 'error' ? <Button label="Tekrar Dene" fullWidth onPress={onRetry} /> : null}
        </View>
      </ScrollView>
      {!isSaving && saveState !== 'error' ? <Button label="Programa Dön" size="lg" fullWidth onPress={onReturn} /> : null}
    </SessionScreen>
  );
}
