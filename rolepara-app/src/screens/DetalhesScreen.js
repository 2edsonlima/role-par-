import React, { useState, useCallback } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Share, Linking, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { buscarEvento, favoritarApi, desfavoritarApi } from '../api';
import { previsaoDoTempo } from '../services';
import { isFavorito, toggleFavorito, atualizarFavoritoLocal } from '../storage';
import { agendarLembrete, cancelarLembrete } from '../notifications';
import { urlCartaz, formatarData, formatarValor } from '../utils';
import { cores } from '../theme';

export default function DetalhesScreen({ route, navigation }) {
  const [evento, setEvento] = useState(route.params.evento);
  const [favorito, setFavorito] = useState(false);
  const [clima, setClima] = useState(null);
  const [climaCarregado, setClimaCarregado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      (async () => {
        let atual = route.params.evento;
        try {
          atual = await buscarEvento(atual.id); // dados mais recentes (após edição)
          await atualizarFavoritoLocal(atual);
        } catch (e) {} // offline: usa o que já temos
        if (!ativo) return;
        setEvento(atual);
        setFavorito(await isFavorito(atual.id));
        const previsao = await previsaoDoTempo(atual.latitude, atual.longitude, atual.data);
        if (ativo) {
          setClima(previsao);
          setClimaCarregado(true);
        }
      })();
      return () => { ativo = false; };
    }, [route.params.evento.id])
  );

  async function alternarFavorito() {
    const virou = await toggleFavorito(evento);
    setFavorito(virou);
    if (virou) {
      const agendou = await agendarLembrete(evento);
      Alert.alert(
        'Salvo nos favoritos ♥',
        agendou ? 'Vamos te lembrar desse evento com uma notificação.' : 'Evento salvo.'
      );
      favoritarApi(evento.id).catch(() => {});
    } else {
      cancelarLembrete(evento.id);
      desfavoritarApi(evento.id).catch(() => {});
    }
  }

  function comoChegar() {
    if (evento.latitude == null || evento.longitude == null) {
      const busca = encodeURIComponent(`${evento.endereco || ''} ${evento.cidade} Pará`);
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${busca}`);
      return;
    }
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${evento.latitude},${evento.longitude}`
    );
  }

  async function compartilhar() {
    const atracoes = evento.atracoes && evento.atracoes.length
      ? `\n🔊 ${evento.atracoes.map((a) => a.nome).join(', ')}` : '';
    await Share.share({
      message:
        `🎉 ${evento.titulo}\n📅 ${formatarData(evento.data)}${evento.horario ? ' às ' + evento.horario : ''}` +
        `\n📍 ${evento.endereco || ''} ${evento.cidade}${atracoes}\n💰 ${formatarValor(evento.valor)}\n\nVia app Rolê Pará`,
    });
  }

  const uri = urlCartaz(evento);

  return (
    <ScrollView style={s.tela} contentContainerStyle={{ paddingBottom: 40 }}>
      {uri ? <Image source={{ uri }} style={s.cartaz} resizeMode="cover" /> : null}

      <View style={s.corpo}>
        <Text style={s.titulo}>{evento.titulo}</Text>
        {evento.status === 'cancelado' ? <Text style={s.cancelado}>EVENTO CANCELADO</Text> : null}

        <Text style={s.linha}>📅 {formatarData(evento.data)}{evento.horario ? ` às ${evento.horario}` : ''}</Text>
        <Text style={s.linha}>📍 {evento.endereco ? `${evento.endereco} · ` : ''}{evento.cidade}</Text>
        {evento.estilo ? <Text style={s.linha}>🎵 {evento.estilo}</Text> : null}
        <Text style={s.valor}>{formatarValor(evento.valor)}</Text>

        {evento.descricao ? <Text style={s.descricao}>{evento.descricao}</Text> : null}

        <Text style={s.secao}>Atrações</Text>
        {evento.atracoes && evento.atracoes.length ? (
          evento.atracoes.map((a) => (
            <Text key={a.id} style={s.atracao}>
              {a.tipo === 'dj' ? '🎧' : '🔊'} {a.nome}
            </Text>
          ))
        ) : (
          <Text style={s.muted}>Atrações a confirmar.</Text>
        )}

        <Text style={s.secao}>Previsão do tempo</Text>
        {clima ? (
          <View style={s.clima}>
            <Text style={s.climaTxt}>{clima.descricao}</Text>
            <Text style={s.climaTxt}>🌡️ {clima.min}°C a {clima.max}°C</Text>
            <Text style={s.climaTxt}>🌧️ Chance de chuva: {clima.chuva}%</Text>
          </View>
        ) : (
          <Text style={s.muted}>
            {climaCarregado ? 'Previsão indisponível para essa data ou local.' : 'Carregando...'}
          </Text>
        )}

        <View style={s.botoes}>
          <TouchableOpacity style={[s.botao, favorito && s.botaoFav]} onPress={alternarFavorito}>
            <Text style={s.botaoTxt}>{favorito ? '♥ Favoritado' : '♡ Favoritar'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.botao} onPress={comoChegar}>
            <Text style={s.botaoTxt}>🗺️ Como chegar</Text>
          </TouchableOpacity>
        </View>
        <View style={s.botoes}>
          <TouchableOpacity style={s.botao} onPress={compartilhar}>
            <Text style={s.botaoTxt}>📤 Compartilhar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.botao}
            onPress={() => navigation.navigate('CadastroEvento', { evento })}
          >
            <Text style={s.botaoTxt}>✏️ Editar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cartaz: { width: '100%', height: 360, backgroundColor: cores.input },
  corpo: { padding: 16 },
  titulo: { color: cores.texto, fontSize: 24, fontWeight: '800', marginBottom: 8 },
  cancelado: { color: cores.erro, fontWeight: '800', marginBottom: 8 },
  linha: { color: cores.muted, fontSize: 15, marginTop: 4 },
  valor: { color: cores.primaria, fontSize: 18, fontWeight: '800', marginTop: 10 },
  descricao: { color: cores.texto, fontSize: 15, lineHeight: 22, marginTop: 14 },
  secao: { color: cores.destaque, fontSize: 16, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  atracao: { color: cores.texto, fontSize: 15, marginBottom: 4 },
  muted: { color: cores.muted },
  clima: { backgroundColor: cores.card, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: cores.borda },
  climaTxt: { color: cores.texto, marginBottom: 2 },
  botoes: { flexDirection: 'row', gap: 10, marginTop: 14 },
  botao: {
    flex: 1, backgroundColor: cores.card, padding: 14, borderRadius: 12, alignItems: 'center',
    borderWidth: 1, borderColor: cores.borda,
  },
  botaoFav: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  botaoTxt: { color: cores.texto, fontWeight: '700' },
});
