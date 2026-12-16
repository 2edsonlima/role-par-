import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, Image, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

import { criarEvento, atualizarEvento, listarAtracoes } from '../api';
import { buscarMunicipiosPA, geocodificarReverso, geocodificarEndereco } from '../services';
import { ESTILOS, urlCartaz } from '../utils';
import Chip from '../components/Chip';
import CidadePicker from '../components/CidadePicker';
import { cores } from '../theme';

export default function CadastroEventoScreen({ route, navigation }) {
  const edicao = route.params && route.params.evento;

  const [titulo, setTitulo] = useState(edicao ? edicao.titulo : '');
  const [descricao, setDescricao] = useState(edicao ? edicao.descricao || '' : '');
  const [data, setData] = useState(edicao ? edicao.data : '');
  const [horario, setHorario] = useState(edicao ? edicao.horario || '' : '');
  const [cidade, setCidade] = useState(edicao ? edicao.cidade : '');
  const [endereco, setEndereco] = useState(edicao ? edicao.endereco || '' : '');
  const [latitude, setLatitude] = useState(edicao && edicao.latitude != null ? String(edicao.latitude) : '');
  const [longitude, setLongitude] = useState(edicao && edicao.longitude != null ? String(edicao.longitude) : '');
  const [estilo, setEstilo] = useState(edicao ? edicao.estilo || '' : '');
  const [valor, setValor] = useState(edicao && edicao.valor ? String(edicao.valor).replace('.', ',') : '');
  const [status, setStatus] = useState(edicao ? edicao.status : 'ativo');
  const [cartaz, setCartaz] = useState(null); // novo cartaz (data URI)
  const [atracoesSel, setAtracoesSel] = useState(edicao ? (edicao.atracoes || []).map((a) => a.id) : []);

  const [atracoes, setAtracoes] = useState([]);
  const [cidades, setCidades] = useState([]);
  const [modalCidade, setModalCidade] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [buscandoLocal, setBuscandoLocal] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: edicao ? 'Editar evento' : 'Novo evento' });
    buscarMunicipiosPA().then(setCidades).catch(() => {});
    listarAtracoes().then(setAtracoes).catch(() => {});
  }, []);

  function tratarImagem(r) {
    if (!r.canceled && r.assets && r.assets[0] && r.assets[0].base64) {
      const a = r.assets[0];
      setCartaz(`data:${a.mimeType || 'image/jpeg'};base64,${a.base64}`);
    }
  }

  async function tirarFoto() {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return Alert.alert('Permissão negada', 'Permita o uso da câmera para fotografar o cartaz.');
    const r = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'], quality: 0.4, base64: true, allowsEditing: true, aspect: [3, 4],
    });
    tratarImagem(r);
  }

  async function escolherGaleria() {
    const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!p.granted) return Alert.alert('Permissão negada', 'Permita o acesso às fotos para escolher o cartaz.');
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], quality: 0.4, base64: true, allowsEditing: true, aspect: [3, 4],
    });
    tratarImagem(r);
  }

  async function usarMinhaLocalizacao() {
    const { status: st } = await Location.requestForegroundPermissionsAsync();
    if (st !== 'granted') {
      return Alert.alert('Permissão negada', 'Permita o acesso à localização para marcar o local do evento.');
    }
    setBuscandoLocal(true);
    try {
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude: lat, longitude: lon } = p.coords;
      setLatitude(String(lat));
      setLongitude(String(lon));
      const rev = await geocodificarReverso(lat, lon);
      if (rev) {
        if (!endereco) setEndereco(rev.endereco);
        const achada = cidades.find((c) => c.toLowerCase() === (rev.cidade || '').toLowerCase());
        if (achada) setCidade(achada);
      }
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível obter sua localização.');
    } finally {
      setBuscandoLocal(false);
    }
  }

  async function buscarCoordenadas() {
    if (!endereco && !cidade) return Alert.alert('Atenção', 'Informe o endereço e a cidade primeiro.');
    setBuscandoLocal(true);
    const r = await geocodificarEndereco(`${endereco}, ${cidade}`);
    setBuscandoLocal(false);
    if (!r) return Alert.alert('Não encontrado', 'Não achamos esse endereço. Tente outro ou use sua localização.');
    setLatitude(String(r.latitude));
    setLongitude(String(r.longitude));
    Alert.alert('Pronto', 'Coordenadas encontradas pelo endereço.');
  }

  function alternarAtracao(id) {
    setAtracoesSel((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  async function salvar() {
    if (!titulo.trim()) return Alert.alert('Atenção', 'Informe o título do evento.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return Alert.alert('Atenção', 'Use a data no formato AAAA-MM-DD (ex.: 2026-12-31).');
    if (horario && !/^\d{2}:\d{2}$/.test(horario)) return Alert.alert('Atenção', 'Use o horário no formato HH:MM (ex.: 22:00).');
    if (!cidade) return Alert.alert('Atenção', 'Escolha a cidade.');

    const lat = latitude.trim() === '' ? null : parseFloat(latitude.replace(',', '.'));
    const lon = longitude.trim() === '' ? null : parseFloat(longitude.replace(',', '.'));

    const payload = {
      titulo: titulo.trim(),
      descricao,
      data,
      horario: horario || null,
      cidade,
      endereco,
      latitude: lat,
      longitude: lon,
      estilo: estilo || null,
      valor: parseFloat((valor || '0').replace(',', '.')) || 0,
      atracoes: atracoesSel,
    };
    if (cartaz) payload.cartaz = cartaz;
    if (edicao) payload.status = status;

    setSalvando(true);
    try {
      if (edicao) await atualizarEvento(edicao.id, payload);
      else await criarEvento(payload);
      Alert.alert('Tudo certo!', edicao ? 'Evento atualizado.' : 'Evento cadastrado.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Erro ao salvar', e.message);
    } finally {
      setSalvando(false);
    }
  }

  const previa = cartaz || (edicao ? urlCartaz(edicao) : null);

  return (
    <ScrollView style={s.tela} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <Text style={s.rotulo}>Cartaz</Text>
      {previa ? <Image source={{ uri: previa }} style={s.previa} resizeMode="cover" /> : null}
      <View style={s.linha}>
        <TouchableOpacity style={s.botaoMini} onPress={tirarFoto}><Text style={s.txt}>📷 Tirar foto</Text></TouchableOpacity>
        <TouchableOpacity style={s.botaoMini} onPress={escolherGaleria}><Text style={s.txt}>🖼️ Galeria</Text></TouchableOpacity>
      </View>

      <Text style={s.rotulo}>Título *</Text>
      <TextInput style={s.input} value={titulo} onChangeText={setTitulo} placeholder="Ex.: Baile da Estrela" placeholderTextColor={cores.muted} />

      <Text style={s.rotulo}>Descrição</Text>
      <TextInput
        style={[s.input, { height: 90, textAlignVertical: 'top' }]} multiline
        value={descricao} onChangeText={setDescricao} placeholder="Conte sobre a festa..." placeholderTextColor={cores.muted}
      />

      <View style={s.linha}>
        <View style={{ flex: 1 }}>
          <Text style={s.rotulo}>Data * (AAAA-MM-DD)</Text>
          <TextInput style={s.input} value={data} onChangeText={setData} placeholder="2026-12-31" placeholderTextColor={cores.muted} maxLength={10} />
        </View>
        <View style={{ width: 110 }}>
          <Text style={s.rotulo}>Hora (HH:MM)</Text>
          <TextInput style={s.input} value={horario} onChangeText={setHorario} placeholder="22:00" placeholderTextColor={cores.muted} maxLength={5} />
        </View>
      </View>

      <Text style={s.rotulo}>Cidade *</Text>
      <TouchableOpacity style={s.input} onPress={() => setModalCidade(true)}>
        <Text style={{ color: cidade ? cores.texto : cores.muted }}>{cidade || 'Toque para escolher o município'}</Text>
      </TouchableOpacity>

      <Text style={s.rotulo}>Endereço / local</Text>
      <TextInput style={s.input} value={endereco} onChangeText={setEndereco} placeholder="Rua, número, bairro ou nome do local" placeholderTextColor={cores.muted} />

      <View style={s.linha}>
        <TouchableOpacity style={s.botaoMini} onPress={usarMinhaLocalizacao}><Text style={s.txt}>📡 Usar minha localização</Text></TouchableOpacity>
        <TouchableOpacity style={s.botaoMini} onPress={buscarCoordenadas}><Text style={s.txt}>🔎 Achar pelo endereço</Text></TouchableOpacity>
      </View>
      {buscandoLocal ? <ActivityIndicator color={cores.primaria} style={{ marginVertical: 6 }} /> : null}
      {latitude && longitude ? (
        <Text style={s.coords}>Coordenadas: {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}</Text>
      ) : null}

      <Text style={s.rotulo}>Estilo musical</Text>
      <View style={s.chips}>
        {ESTILOS.map((e) => (
          <Chip key={e} label={e} ativo={estilo === e} onPress={() => setEstilo(estilo === e ? '' : e)} />
        ))}
      </View>

      <Text style={s.rotulo}>Valor do ingresso (R$) — deixe vazio se for grátis</Text>
      <TextInput style={s.input} value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="0,00" placeholderTextColor={cores.muted} />

      <Text style={s.rotulo}>Aparelhagens e DJs</Text>
      <View style={s.chips}>
        {atracoes.length === 0 ? <Text style={{ color: cores.muted }}>Cadastre atrações na aba "Aparelhagens e DJs".</Text> : null}
        {atracoes.map((a) => (
          <Chip
            key={a.id}
            label={`${a.tipo === 'dj' ? '🎧' : '🔊'} ${a.nome}`}
            ativo={atracoesSel.includes(a.id)}
            onPress={() => alternarAtracao(a.id)}
          />
        ))}
      </View>

      {edicao ? (
        <>
          <Text style={s.rotulo}>Situação</Text>
          <View style={s.chips}>
            <Chip label="Ativo" ativo={status === 'ativo'} onPress={() => setStatus('ativo')} />
            <Chip label="Cancelado" ativo={status === 'cancelado'} onPress={() => setStatus('cancelado')} />
          </View>
        </>
      ) : null}

      <TouchableOpacity style={[s.salvar, salvando && { opacity: 0.6 }]} onPress={salvar} disabled={salvando}>
        {salvando ? <ActivityIndicator color="#fff" /> : <Text style={s.salvarTxt}>{edicao ? 'Salvar alterações' : 'Cadastrar evento'}</Text>}
      </TouchableOpacity>

      <CidadePicker
        visivel={modalCidade}
        cidades={cidades}
        onFechar={() => setModalCidade(false)}
        onSelecionar={(c) => { setCidade(c); setModalCidade(false); }}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rotulo: { color: cores.muted, fontSize: 13, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: cores.input, color: cores.texto, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: cores.borda,
  },
  linha: { flexDirection: 'row', gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  previa: { width: 150, height: 200, borderRadius: 10, marginBottom: 10, backgroundColor: cores.input },
  botaoMini: {
    flex: 1, backgroundColor: cores.card, padding: 12, borderRadius: 10, alignItems: 'center',
    borderWidth: 1, borderColor: cores.borda, marginTop: 4,
  },
  txt: { color: cores.texto, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  coords: { color: cores.destaque, fontSize: 12, marginTop: 8 },
  salvar: { backgroundColor: cores.primaria, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 26 },
  salvarTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
