import React, { useState } from 'react';
import { Modal, View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { cores } from '../theme';

export default function CidadePicker({ visivel, cidades, onFechar, onSelecionar, permitirTodas }) {
  const [busca, setBusca] = useState('');
  const lista = cidades.filter((c) => c.toLowerCase().includes(busca.toLowerCase()));

  function escolher(c) {
    setBusca('');
    onSelecionar(c);
  }

  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={onFechar}>
      <View style={s.tela}>
        <Text style={s.titulo}>Escolha a cidade</Text>
        <TextInput
          style={s.input}
          placeholder="Buscar município..."
          placeholderTextColor={cores.muted}
          value={busca}
          onChangeText={setBusca}
        />
        <FlatList
          data={lista}
          keyExtractor={(c) => c}
          ListHeaderComponent={
            permitirTodas ? (
              <TouchableOpacity style={s.item} onPress={() => escolher('')}>
                <Text style={[s.itemTxt, { color: cores.destaque }]}>Todas as cidades</Text>
              </TouchableOpacity>
            ) : null
          }
          ListEmptyComponent={<Text style={s.vazio}>Nenhum município encontrado.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={s.item} onPress={() => escolher(item)}>
              <Text style={s.itemTxt}>{item}</Text>
            </TouchableOpacity>
          )}
        />
        <TouchableOpacity style={s.fechar} onPress={onFechar}>
          <Text style={s.fecharTxt}>Fechar</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, padding: 16, paddingTop: 50 },
  titulo: { color: cores.texto, fontSize: 20, fontWeight: '700', marginBottom: 12 },
  input: {
    backgroundColor: cores.input, color: cores.texto, borderRadius: 10,
    padding: 12, borderWidth: 1, borderColor: cores.borda, marginBottom: 8,
  },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: cores.borda },
  itemTxt: { color: cores.texto, fontSize: 16 },
  vazio: { color: cores.muted, textAlign: 'center', marginTop: 20 },
  fechar: { backgroundColor: cores.card, padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  fecharTxt: { color: cores.texto, fontWeight: '700' },
});
