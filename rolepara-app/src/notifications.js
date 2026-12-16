import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dataHoraEvento } from './utils';

const KEY = '@rolepara:notifs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function prepararNotificacoes() {
  if (Platform.OS === 'android') {
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Eventos',
      importance: Notifications.AndroidImportance.DEFAULT
    });
  } catch (e) {
    console.log('Canal de notificação não configurado:', e.message);
  }
}
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.status === 'granted';
}

async function lerMapa() {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : {};
}

// Agenda um lembrete na véspera (18h). Se já passou, agenda para o dia do evento (10h).
export async function agendarLembrete(evento) {
  const ok = await prepararNotificacoes();
  if (!ok) return false;

  const inicio = dataHoraEvento(evento);
  const vespera = new Date(inicio.getTime() - 24 * 60 * 60 * 1000);
  vespera.setHours(18, 0, 0, 0);
  const diaDoEvento = new Date(inicio);
  diaDoEvento.setHours(10, 0, 0, 0);
  const agora = new Date();

  let quando = null;
  let texto = '';
  if (vespera > agora) {
    quando = vespera;
    texto = `Amanhã tem ${evento.titulo} em ${evento.cidade}!`;
  } else if (diaDoEvento > agora) {
    quando = diaDoEvento;
    texto = `Hoje tem ${evento.titulo} em ${evento.cidade}!`;
  }
  if (!quando) return false;

  await cancelarLembrete(evento.id);
  const notifId = await Notifications.scheduleNotificationAsync({
    content: { title: 'Lembrete de evento 🎉', body: texto },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: quando,
      channelId: 'default',
    },
  });

  const mapa = await lerMapa();
  mapa[evento.id] = notifId;
  await AsyncStorage.setItem(KEY, JSON.stringify(mapa));
  return true;
}

export async function cancelarLembrete(eventoId) {
  const mapa = await lerMapa();
  if (mapa[eventoId]) {
    try {
      await Notifications.cancelScheduledNotificationAsync(mapa[eventoId]);
    } catch (e) {}
    delete mapa[eventoId];
    await AsyncStorage.setItem(KEY, JSON.stringify(mapa));
  }
}
