// APIs externas: IBGE (municípios), Open-Meteo (clima) e Nominatim/OpenStreetMap (endereços)

let cacheMunicipios = null;

export async function buscarMunicipiosPA() {
  if (cacheMunicipios) return cacheMunicipios;
  // 15 = código do Pará no IBGE
  const res = await fetch(
    'https://servicodados.ibge.gov.br/api/v1/localidades/estados/15/municipios?orderBy=nome'
  );
  const dados = await res.json();
  cacheMunicipios = dados.map((m) => m.nome);
  return cacheMunicipios;
}

const CODIGOS_CLIMA = {
  0: 'Céu limpo', 1: 'Predominantemente limpo', 2: 'Parcialmente nublado', 3: 'Nublado',
  45: 'Neblina', 48: 'Neblina', 51: 'Garoa fraca', 53: 'Garoa', 55: 'Garoa forte',
  61: 'Chuva fraca', 63: 'Chuva', 65: 'Chuva forte', 80: 'Pancadas de chuva',
  81: 'Pancadas de chuva', 82: 'Pancadas fortes', 95: 'Trovoadas', 96: 'Trovoadas com granizo',
  99: 'Trovoadas com granizo',
};

export async function previsaoDoTempo(latitude, longitude, data) {
  if (latitude == null || longitude == null || !data) return null;
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=America%2FBelem&start_date=${data}&end_date=${data}`;
    const res = await fetch(url);
    if (!res.ok) return null; // datas muito distantes ficam fora do alcance da previsão
    const j = await res.json();
    const d = j.daily;
    if (!d || !d.time || !d.time.length) return null;
    return {
      descricao: CODIGOS_CLIMA[d.weathercode[0]] || 'Sem descrição',
      max: Math.round(d.temperature_2m_max[0]),
      min: Math.round(d.temperature_2m_min[0]),
      chuva: d.precipitation_probability_max[0],
    };
  } catch (e) {
    return null;
  }
}

const CABECALHO_NOMINATIM = {
  'User-Agent': 'RolePara/1.0 (trabalho academico)',
  'Accept-Language': 'pt-BR',
};

export async function geocodificarReverso(latitude, longitude) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
      { headers: CABECALHO_NOMINATIM }
    );
    const j = await res.json();
    if (!j || !j.address) return null;
    const a = j.address;
    const rua = [a.road, a.house_number].filter(Boolean).join(', ');
    const bairro = a.suburb || a.neighbourhood || '';
    const cidade = a.city || a.town || a.municipality || a.village || '';
    return {
      endereco: [rua, bairro].filter(Boolean).join(' - ') || j.display_name,
      cidade,
    };
  } catch (e) {
    return null;
  }
}

export async function geocodificarEndereco(texto) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(texto + ', Pará')}`,
      { headers: CABECALHO_NOMINATIM }
    );
    const j = await res.json();
    if (!j || !j.length) return null;
    return { latitude: parseFloat(j[0].lat), longitude: parseFloat(j[0].lon) };
  } catch (e) {
    return null;
  }
}
