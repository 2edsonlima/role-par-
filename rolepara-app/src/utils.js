import { API_URL } from './config';

export const ESTILOS = [
  'Tecnobrega', 'Brega', 'Melody', 'Calypso', 'Aparelhagem',
  'Forró', 'Sertanejo', 'Funk', 'Eletrônico', 'Pagode', 'Reggae',
];

export function urlCartaz(evento) {
  if (!evento || !evento.tem_cartaz) return null;
  return `${API_URL}/eventos/${evento.id}/cartaz?v=${encodeURIComponent(evento.atualizado_em || '')}`;
}

export function formatarData(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export function formatarValor(v) {
  if (!v || Number(v) === 0) return 'Gratuito';
  return `R$ ${Number(v).toFixed(2).replace('.', ',')}`;
}

export function dataHoraEvento(evento) {
  const hora = evento.horario && /^\d{2}:\d{2}$/.test(evento.horario) ? evento.horario : '20:00';
  return new Date(`${evento.data}T${hora}:00`);
}

export function distanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
