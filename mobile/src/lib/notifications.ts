import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupNotificationsAsync(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('orders', {
        name: 'Commandes / الطلبات',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 200, 150, 200],
      });
    }
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function notifyOrderConfirmed(orderNumber: string, isArabic: boolean): Promise<void> {
  try {
    const granted = await setupNotificationsAsync();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: isArabic ? 'تم تسجيل طلبك' : 'Commande enregistrée',
        body: isArabic
          ? `تم تأكيد الطلب رقم ${orderNumber}. الدفع عند الاستلام.`
          : `Votre commande ${orderNumber} est confirmée. Paiement à la livraison.`,
        data: { orderNumber },
      },
      trigger: null,
    });
  } catch {
    // Gracefully ignore on environments without notification permissions
  }
}
