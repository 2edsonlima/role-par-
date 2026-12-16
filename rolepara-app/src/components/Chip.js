import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { cores } from '../theme';

export default function Chip({ label, ativo, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, ativo && s.ativo]}>
      <Text style={[s.txt, ativo && s.txtAtivo]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: cores.card,
    borderWidth: 1,
    borderColor: cores.borda,
    marginRight: 8,
    marginBottom: 8,
  },
  ativo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  txt: { color: cores.muted, fontSize: 13 },
  txtAtivo: { color: '#fff', fontWeight: '700' },
});
