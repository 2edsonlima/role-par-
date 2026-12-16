import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getFavoritos } from '../storage';
import EventCard from '../components/EventCard';
import { cores } from '../theme';

export default function FavoritosScreen({ navigation }) {
  const [lista, setLista] = useState([]);

  useFocusEffect(
    useCallback(() => {
      getFavoritos().then((fav) =>
        setLista([...fav].sort((a, b) => (a.data + (a.horario || '')).localeCompare(b.data + (b.horario || ''))))
      );
    }, [])
  );

  return (
    <View style={s.tela}>
      <FlatList
        data={lista}
        keyExtractor={(e) => String(e.id)}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          lista.length ? <Text style={s.nota}>Disponível mesmo sem internet.</Text> : null
        }
        ListEmptyComponent={
          <Text style={s.vazio}>
            Você ainda não favoritou nenhum evento.{'\n'}Toque em ♥ nos detalhes de uma festa para salvar.
          </Text>
        }
        renderItem={({ item }) => (
          <EventCard evento={item} onPress={() => navigation.navigate('Detalhes', { evento: item })} />
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  nota: { color: cores.muted, fontSize: 12, marginBottom: 10 },
  vazio: { color: cores.muted, textAlign: 'center', marginTop: 60, lineHeight: 22 },
});
