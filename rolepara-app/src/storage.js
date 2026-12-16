import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_FAV = '@rolepara:favoritos';
const KEY_CACHE = '@rolepara:cache_eventos';

export async function getFavoritos() {
  const raw = await AsyncStorage.getItem(KEY_FAV);
  return raw ? JSON.parse(raw) : [];
}

export async function isFavorito(id) {
  const lista = await getFavoritos();
  return lista.some((e) => e.id === id);
}

// Retorna true se virou favorito, false se foi removido
export async function toggleFavorito(evento) {
  const lista = await getFavoritos();
  const existe = lista.some((e) => e.id === evento.id);
  const nova = existe ? lista.filter((e) => e.id !== evento.id) : [...lista, evento];
  await AsyncStorage.setItem(KEY_FAV, JSON.stringify(nova));
  return !existe;
}

// Mantém o favorito atualizado quando o evento é editado
export async function atualizarFavoritoLocal(evento) {
  const lista = await getFavoritos();
  if (!lista.some((e) => e.id === evento.id)) return;
  await AsyncStorage.setItem(
    KEY_FAV,
    JSON.stringify(lista.map((e) => (e.id === evento.id ? evento : e)))
  );
}

export async function salvarCache(eventos) {
  await AsyncStorage.setItem(KEY_CACHE, JSON.stringify(eventos));
}

export async function lerCache() {
  const raw = await AsyncStorage.getItem(KEY_CACHE);
  return raw ? JSON.parse(raw) : [];
}
