import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

const CHANNEL_ID = 'guardia-reminder-assessment';

if (Platform.OS === 'android') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

type NotificationPermission = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;

type Props = {
  cardColor: string;
  textColor: string;
  mutedColor: string;
  lineColor: string;
  accentColor: string;
  onAccentColor: string;
  successColor: string;
  warningColor: string;
};

export function NotificationAssessmentCard({
  cardColor,
  textColor,
  mutedColor,
  lineColor,
  accentColor,
  onAccentColor,
  successColor,
  warningColor,
}: Props) {
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [channel, setChannel] = useState<Notifications.NotificationChannel | null>(null);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showBreakPreview, setShowBreakPreview] = useState(false);
  const channelBlocked = channel?.importance === Notifications.AndroidImportance.NONE;
  const canSchedule = permission?.granted === true && !channelBlocked;
  const channelRecoveryMessage = 'Enable the Guardia reminder test channel in Android Settings to schedule a reminder.';

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Guardia reminder test',
          description: 'Temporary channel for the Android notification assessment.',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      const [currentPermission, channels] = await Promise.all([
        Notifications.getPermissionsAsync(),
        Platform.OS === 'android' ? Notifications.getNotificationChannelsAsync() : Promise.resolve([]),
      ]);

      setPermission(currentPermission);
      setChannel(channels.find((item) => item.id === CHANNEL_ID) ?? null);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Could not read notification settings.');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const initialCheck = setTimeout(() => void refresh(), 0);
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      setMessage(`Notification received at ${new Date(notification.date).toLocaleTimeString()}.`);
    });
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(() => {
      setMessage(`Notification opened at ${new Date().toLocaleTimeString()}.`);
    });

    return () => {
      clearTimeout(initialCheck);
      appStateSubscription.remove();
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [refresh]);

  const requestPermission = async () => {
    setMessage(null);
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Guardia reminder test',
          description: 'Temporary channel for the Android notification assessment.',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }
      const updatedPermission = await Notifications.requestPermissionsAsync();
      setPermission(updatedPermission);
      setMessage(
        updatedPermission.granted
          ? 'Notification permission is allowed.'
          : 'Permission was not granted. Check app notification settings to test again.',
      );
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Could not request notification permission.');
    }
  };

  const scheduleTestNotification = async () => {
    if (!permission?.granted) {
      setMessage('Allow notifications before scheduling the test reminder.');
      return;
    }
    if (channelBlocked) {
      setMessage(channelRecoveryMessage);
      return;
    }

    setMessage(null);
    try {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Guardia reminder test',
          body: 'This local reminder was scheduled by the notification assessment probe.',
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 30,
          channelId: CHANNEL_ID,
        },
      });
      setMessage(`Reminder ${identifier} is scheduled for about 30 seconds from now.`);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Could not schedule the test reminder.');
    }
  };

  const permissionLabel = permission
    ? permission.granted
      ? 'Allowed'
      : permission.status === 'denied'
        ? permission.canAskAgain
          ? 'Denied; can ask again'
          : 'Denied; change it in Settings'
        : 'Not requested'
    : 'Checking';
  const channelLabel = channel
    ? channelBlocked
      ? 'Blocked in Android settings'
      : `${channel.name ?? 'Available'} (importance ${channel.importance})`
    : Platform.OS === 'android'
      ? 'Unavailable'
      : 'Android only';

  if (Platform.OS !== 'android') return null;

  return (
    <View style={[styles.card, { backgroundColor: cardColor }]}>
      <Text style={[styles.title, { color: textColor }]}>Notifications and break assessment</Text>
      <Text style={[styles.body, { color: mutedColor }]}>
        Check local reminder delivery while Guardia is open and in the background. This probe does not use push notifications.
      </Text>
      <Text style={[styles.status, { color: permission?.granted ? successColor : warningColor }]}>
        Notification permission: {permissionLabel}
      </Text>
      <Text style={[styles.status, { color: channelBlocked ? warningColor : mutedColor }]}>
        Android channel: {channelLabel}
      </Text>
      {channelBlocked ? (
        <Text style={[styles.body, { color: warningColor }]}>{channelRecoveryMessage}</Text>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void refresh()}
          style={[styles.button, styles.secondary, { borderColor: accentColor }]}
        >
          <Text style={[styles.secondaryText, { color: accentColor }]}>{checking ? 'Checking…' : 'Refresh notification status'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void requestPermission()}
          style={[styles.button, { backgroundColor: accentColor }]}
        >
          <Text style={[styles.buttonText, { color: onAccentColor }]}>Request notification permission</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={!canSchedule}
          onPress={() => void scheduleTestNotification()}
          style={[styles.button, styles.secondary, { borderColor: accentColor, opacity: canSchedule ? 1 : 0.55 }]}
        >
          <Text style={[styles.secondaryText, { color: accentColor }]}>Schedule 30-second test reminder</Text>
        </Pressable>
      </View>

      {message ? <Text accessibilityLiveRegion="polite" style={[styles.body, styles.message, { color: mutedColor }]}>{message}</Text> : null}

      <View style={[styles.breakSection, { borderTopColor: lineColor }]}>
        <Text style={[styles.subtitle, { color: textColor }]}>Break presentation</Text>
        <Text style={[styles.body, { color: mutedColor }]}>
          An in-app break can be shown while Guardia is open. In the background, Android may prevent Guardia from opening over another app; a notification can remind the user but cannot enforce the break.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showBreakPreview }}
          onPress={() => setShowBreakPreview((visible) => !visible)}
          style={[styles.button, styles.secondary, { borderColor: accentColor }]}
        >
          <Text style={[styles.secondaryText, { color: accentColor }]}>
            {showBreakPreview ? 'Hide in-app break preview' : 'Preview in-app break'}
          </Text>
        </Pressable>
        {showBreakPreview ? (
          <View style={[styles.preview, { borderColor: lineColor }]}>
            <Text style={[styles.subtitle, { color: textColor }]}>Break time</Text>
            <Text style={[styles.body, { color: mutedColor }]}>Take a short break. This sample screen appears only inside Guardia and does not block other apps.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowBreakPreview(false)}
              style={[styles.button, { backgroundColor: accentColor }]}
            >
              <Text style={[styles.buttonText, { color: onAccentColor }]}>Acknowledge break</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  subtitle: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  body: { fontSize: 14, lineHeight: 20 },
  status: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  actions: { gap: 10, marginTop: 14 },
  button: { alignItems: 'center', borderRadius: 10, justifyContent: 'center', minHeight: 48, paddingHorizontal: 14 },
  buttonText: { color: '#ffffff', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  secondary: { backgroundColor: 'transparent', borderWidth: 1 },
  secondaryText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  message: { marginTop: 10 },
  breakSection: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 14, paddingTop: 14 },
  preview: { borderRadius: 12, borderWidth: 1, marginTop: 12, padding: 12 },
});
