import { API_URL } from './config';

async function req(caminho, opcoes = {}) {
  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 8000);
  try {
    const res = await fetch(`${API_URL}${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      signal: controle.signal,
      ...opcoes,
    });
    const dados = await res.json().catch(() => null);
    if (!res.ok) throw new Error((dados && dados.erro) || `Erro ${res.status}`);
    return dados;
  } finally {
    clearTimeout(tempo);
  }
}

function qs(obj) {
  const partes = Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return partes.length ? `?${partes.join('&')}` : '';
}

// Eventos
export const listarEventos = (filtros = {}) => req(`/eventos${qs({ proximos: '1', ...filtros })}`);
export const buscarEvento = (id) => req(`/eventos/${id}`);
export const criarEvento = (dados) => req('/eventos', { method: 'POST', body: JSON.stringify(dados) });
export const atualizarEvento = (id, dados) =>
  req(`/eventos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });

// Atrações (aparelhagens e DJs)
export const listarAtracoes = (filtros = {}) => req(`/atracoes${qs(filtros)}`);
export const criarAtracao = (dados) => req('/atracoes', { method: 'POST', body: JSON.stringify(dados) });
export const atualizarAtracao = (id, dados) =>
  req(`/atracoes/${id}`, { method: 'PUT', body: JSON.stringify(dados) });

// Favoritos
export const favoritarApi = (id) => req('/favoritos', { method: 'POST', body: JSON.stringify({ evento_id: id }) });
export const desfavoritarApi = (id) => req(`/favoritos/${id}`, { method: 'DELETE' });
