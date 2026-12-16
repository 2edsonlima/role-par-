import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity, ScrollView,
  RefreshControl, StyleSheet, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';

import { listarEventos, listarAtracoes } from '../api';
import { buscarMunicipiosPA } from '../services';
import { salvarCache, lerCache } from '../storage';
import { ESTILOS, distanciaKm } from '../utils';
import EventCard from '../components/EventCard';
import Chip from '../components/Chip';
import CidadePicker from '../components/CidadePicker';
import { cores } from '../theme';

export default function EventosScreen({ navigation }) {
  const [eventos, setEventos] = useState([]);
  const [atracoes, setAtracoes] = useState([]);
  const [cidades, setCidades] = useState([]);

  const [q, setQ] = useState('');
  const [cidade, setCidade] = useState('');
  const [estilo, setEstilo] = useState('');
  const [atracao, setAtracao] = useState(null);
  const [data, setData] = useState('');
  const [perto, setPerto] = useState(false);
  const [pos, setPos] = useState(null);

  const [carregando, setCarregando] = useState(false);
  const [offline, setOffline] = useState(false);
  const [modalCidade, setModalCidade] = useState(false);

  useEffect(() => {
    buscarMunicipiosPA().then(setCidades).catch(() => {});
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : '';
    try {
      const lista = await listarEventos({ q, cidade, estilo, data: dataValida, atracao });
      setEventos(lista);
      setOffline(false);
      if (!q && !cidade && !estilo && !dataValida && !atracao) salvarCache(lista);
      listarAtracoes().then(setAtracoes).catch(() => {});
    } catch (e) {
      const cache = await lerCache(); // sem internet/servidor: mostra o último resultado salvo
      setEventos(cache);
      setOffline(true);
    } finally {
      setCarregando(false);
    }
  }, [q, cidade, estilo, data, atracao]);

  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(carregar, 300);
      return () => clearTimeout(t);
    }, [carregar])
  );

  async function alternarPerto() {
    if (perto) {
      setPerto(false);
      return;
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Permita o acesso à localização para ver eventos perto de você.');
      return;
    }
    try {
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPos({ latitude: p.coords.latitude, longitude: p.coords.longitude });
      setPerto(true);
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível obter sua localização.');
    }
  }

  const exibidos = useMemo(() => {
    if (!perto || !pos) return eventos.map((e) => ({ evento: e, distancia: null }));
    return eventos
      .filter((e) => e.latitude != null && e.longitude != null)
      .map((e) => ({
        evento: e,
        distancia: distanciaKm(pos.latitude, pos.longitude, e.latitude, e.longitude),
      }))
      .filter((x) => x.distancia <= 100)
      .sort((a, b) => a.distancia - b.distancia);
  }, [eventos, perto, pos]);

  const cabecalho = (
    <View style={{ marginBottom: 6 }}>
      {offline ? (
        <Text style={s.aviso}>Sem conexão com o servidor. Mostrando os últimos eventos salvos.</Text>
      ) : null}

      <TextInput
        style={s.input}
        placeholder="🔍 Buscar evento..."
        placeholderTextColor={cores.muted}
        value={q}
        onChangeText={setQ}
      />

      <View style={s.linhaFiltros}>
        <TouchableOpacity style={s.botaoFiltro} onPress={() => setModalCidade(true)}>
          <Text style={s.botaoTxt} numberOfLines={1}>📍 {cidade || 'Todas as cidades'}</Text>
        </TouchableOpacity>
        <TextInput
          style={[s.input, { flex: 1, marginBottom: 0, marginLeft: 8 }]}
          placeholder="Data AAAA-MM-DD"
          placeholderTextColor={cores.muted}
          value={data}
          onChangeText={setData}
          maxLength={10}
        />
      </View>

      <TouchableOpacity style={[s.perto, perto && s.pertoAtivo]} onPress={alternarPerto}>
        <Text style={s.botaoTxt}>{perto ? '✓ Eventos perto de mim (100 km)' : '📡 Eventos perto de mim'}</Text>
      </TouchableOpacity>

      <Text style={s.rotulo}>Estilo musical</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Chip label="Todos" ativo={!estilo} onPress={() => setEstilo('')} />
        {ESTILOS.map((e) => (
          <Chip key={e} label={e} ativo={estilo === e} onPress={() => setEstilo(estilo === e ? '' : e)} />
        ))}
      </ScrollView>

      {atracoes.length > 0 ? (
        <>
          <Text style={s.rotulo}>Aparelhagem / DJ</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chip label="Todas" ativo={!atracao} onPress={() => setAtracao(null)} />
            {atracoes.map((a) => (
              <Chip
                key={a.id}
                label={a.nome}
                ativo={atracao === a.id}
                onPress={() => setAtracao(atracao === a.id ? null : a.id)}
              />
            ))}
          </ScrollView>
        </>
      ) : null}
    </View>
  );

  return (
    <View style={s.tela}>
      <FlatList
        data={exibidos}
        keyExtractor={(x) => String(x.evento.id)}
        ListHeaderComponent={cabecalho}
        refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cores.primaria} />}
        ListEmptyComponent={
          !carregando ? <Text style={s.vazio}>Nenhum evento encontrado com esses filtros.</Text> : null
        }
        renderItem={({ item }) => (
          <EventCard
            evento={item.evento}
            distancia={item.distancia}
            onPress={() => navigation.navigate('Detalhes', { evento: item.evento })}
          />
        )}
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
      />

      <TouchableOpacity style={s.fab} onPress={() => navigation.navigate('CadastroEvento')}>
        <Text style={s.fabTxt}>＋</Text>
      </TouchableOpacity>

      <CidadePicker
        visivel={modalCidade}
        cidades={cidades}
        permitirTodas
        onFechar={() => setModalCidade(false)}
        onSelecionar={(c) => {
          setCidade(c);
          setModalCidade(false);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  aviso: {
    backgroundColor: '#4A2A00', color: cores.destaque, padding: 10,
    borderRadius: 10, marginBottom: 10, fontSize: 13,
  },
  input: {
    backgroundColor: cores.input, color: cores.texto, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: cores.borda, marginBottom: 10,
  },
  linhaFiltros: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  botaoFiltro: {
    backgroundColor: cores.card, padding: 12, borderRadius: 10, borderWidth: 1,
    borderColor: cores.borda, maxWidth: '50%',
  },
  botaoTxt: { color: cores.texto, fontSize: 14 },
  perto: {
    backgroundColor: cores.card, padding: 12, borderRadius: 10, borderWidth: 1,
    borderColor: cores.borda, marginBottom: 6,
  },
  pertoAtivo: { borderColor: cores.primaria },
  rotulo: { color: cores.muted, fontSize: 12, marginTop: 8, marginBottom: 6 },
  vazio: { color: cores.muted, textAlign: 'center', marginTop: 40 },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 29,
    backgroundColor: cores.primaria, alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
  fabTxt: { color: '#fff', fontSize: 30, marginTop: -2 },
});
