import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { listarAtracoes, criarAtracao, atualizarAtracao, listarEventos } from '../api';
import { formatarData } from '../utils';
import Chip from '../components/Chip';
import { cores } from '../theme';

export default function AparelhagensScreen({ navigation }) {
  const [lista, setLista] = useState([]);
  const [tipoFiltro, setTipoFiltro] = useState('');
  const [aberta, setAberta] = useState(null); // id da atração expandida
  const [proximos, setProximos] = useState([]);

  const [formAberto, setFormAberto] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('aparelhagem');
  const [cidade, setCidade] = useState('');
  const [descricao, setDescricao] = useState('');

  const carregar = useCallback(async () => {
    try {
      setLista(await listarAtracoes({ tipo: tipoFiltro }));
    } catch (e) {
      Alert.alert('Sem conexão', 'Não foi possível carregar as atrações.');
    }
  }, [tipoFiltro]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  async function expandir(a) {
    if (aberta === a.id) return setAberta(null);
    setAberta(a.id);
    try {
      setProximos(await listarEventos({ atracao: a.id }));
    } catch (e) {
      setProximos([]);
    }
  }

  function limparForm() {
    setEditandoId(null); setNome(''); setTipo('aparelhagem'); setCidade(''); setDescricao('');
    setFormAberto(false);
  }

  function editar(a) {
    setEditandoId(a.id); setNome(a.nome); setTipo(a.tipo); setCidade(a.cidade || ''); setDescricao(a.descricao || '');
    setFormAberto(true);
  }

  async function salvar() {
    if (!nome.trim()) return Alert.alert('Atenção', 'Informe o nome.');
    const dados = { nome, tipo, cidade, descricao };
    try {
      if (editandoId) await atualizarAtracao(editandoId, dados);
      else await criarAtracao(dados);
      limparForm();
      carregar();
    } catch (e) {
      Alert.alert('Erro ao salvar', e.message);
    }
  }

  const form = (
    <View style={s.form}>
      <Text style={s.formTitulo}>{editandoId ? 'Editar atração' : 'Nova aparelhagem ou DJ'}</Text>
      <View style={{ flexDirection: 'row' }}>
        <Chip label="🔊 Aparelhagem" ativo={tipo === 'aparelhagem'} onPress={() => setTipo('aparelhagem')} />
        <Chip label="🎧 DJ" ativo={tipo === 'dj'} onPress={() => setTipo('dj')} />
      </View>
      <TextInput style={s.input} placeholder="Nome" placeholderTextColor={cores.muted} value={nome} onChangeText={setNome} />
      <TextInput style={s.input} placeholder="Cidade de origem" placeholderTextColor={cores.muted} value={cidade} onChangeText={setCidade} />
      <TextInput style={s.input} placeholder="Descrição" placeholderTextColor={cores.muted} value={descricao} onChangeText={setDescricao} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity style={[s.btn, { backgroundColor: cores.primaria }]} onPress={salvar}>
          <Text style={s.btnTxt}>{editandoId ? 'Salvar' : 'Cadastrar'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.btn} onPress={limparForm}><Text style={s.btnTxt}>Cancelar</Text></TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={s.tela}>
      <FlatList
        data={lista}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', marginBottom: 6 }}>
              <Chip label="Todos" ativo={!tipoFiltro} onPress={() => setTipoFiltro('')} />
              <Chip label="Aparelhagens" ativo={tipoFiltro === 'aparelhagem'} onPress={() => setTipoFiltro('aparelhagem')} />
              <Chip label="DJs" ativo={tipoFiltro === 'dj'} onPress={() => setTipoFiltro('dj')} />
            </View>
            {formAberto ? form : (
              <TouchableOpacity style={s.novo} onPress={() => setFormAberto(true)}>
                <Text style={s.btnTxt}>＋ Cadastrar aparelhagem ou DJ</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        ListEmptyComponent={<Text style={s.vazio}>Nenhuma atração cadastrada.</Text>}
        renderItem={({ item: a }) => (
          <TouchableOpacity style={s.card} onPress={() => expandir(a)} onLongPress={() => editar(a)}>
            <Text style={s.nome}>{a.tipo === 'dj' ? '🎧' : '🔊'} {a.nome}</Text>
            {a.cidade ? <Text style={s.sub}>📍 {a.cidade}</Text> : null}
            {a.descricao ? <Text style={s.sub}>{a.descricao}</Text> : null}
            {aberta === a.id ? (
              <View style={{ marginTop: 10 }}>
                <Text style={s.proximosTitulo}>Próximos eventos</Text>
                {proximos.length === 0 ? <Text style={s.sub}>Nenhum evento marcado.</Text> : null}
                {proximos.map((e) => (
                  <TouchableOpacity key={e.id} onPress={() => navigation.navigate('Detalhes', { evento: e })}>
                    <Text style={s.evento}>• {formatarData(e.data)} — {e.titulo} ({e.cidade})</Text>
                  </TouchableOpacity>
                ))}
                <Text style={s.dica}>Segure o cartão para editar.</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  novo: { backgroundColor: cores.card, padding: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: cores.borda, marginBottom: 14 },
  form: { backgroundColor: cores.card, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: cores.borda, marginBottom: 14 },
  formTitulo: { color: cores.texto, fontWeight: '700', fontSize: 16, marginBottom: 10 },
  input: { backgroundColor: cores.input, color: cores.texto, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: cores.borda, marginBottom: 8 },
  btn: { flex: 1, backgroundColor: cores.input, padding: 12, borderRadius: 10, alignItems: 'center' },
  btnTxt: { color: cores.texto, fontWeight: '700' },
  card: { backgroundColor: cores.card, padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: cores.borda },
  nome: { color: cores.texto, fontSize: 17, fontWeight: '700' },
  sub: { color: cores.muted, marginTop: 3 },
  proximosTitulo: { color: cores.destaque, fontWeight: '700', marginBottom: 4 },
  evento: { color: cores.texto, marginTop: 4 },
  dica: { color: cores.muted, fontSize: 11, marginTop: 10 },
  vazio: { color: cores.muted, textAlign: 'center', marginTop: 40 },
});
