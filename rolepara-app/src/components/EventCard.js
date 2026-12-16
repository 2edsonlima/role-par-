import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { cores } from '../theme';
import { urlCartaz, formatarData, formatarValor } from '../utils';

export default function EventCard({ evento, onPress, distancia }) {
  const uri = urlCartaz(evento);
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.85}>
      {uri ? (
        <Image source={{ uri }} style={s.img} />
      ) : (
        <View style={[s.img, s.semImg]}>
          <Text style={{ fontSize: 32 }}>🎶</Text>
        </View>
      )}
      <View style={s.info}>
        <Text style={s.titulo} numberOfLines={2}>{evento.titulo}</Text>
        <Text style={s.linha}>
          📅 {formatarData(evento.data)}{evento.horario ? ` · ${evento.horario}` : ''}
        </Text>
        <Text style={s.linha}>
          📍 {evento.cidade}{distancia != null ? ` · ${distancia.toFixed(0)} km` : ''}
        </Text>
        {evento.atracoes && evento.atracoes.length > 0 ? (
          <Text style={s.atracao} numberOfLines={1}>
            🔊 {evento.atracoes.map((a) => a.nome).join(', ')}
          </Text>
        ) : null}
        <Text style={s.valor}>{formatarValor(evento.valor)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: cores.card,
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: cores.borda,
  },
  img: { width: 100, height: 130, backgroundColor: cores.input },
  semImg: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, padding: 10, justifyContent: 'center' },
  titulo: { color: cores.texto, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  linha: { color: cores.muted, fontSize: 13, marginTop: 2 },
  atracao: { color: cores.destaque, fontSize: 13, marginTop: 2 },
  valor: { color: cores.primaria, fontWeight: '700', marginTop: 6 },
});
