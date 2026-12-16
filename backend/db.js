const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'rolepara.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS atracoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'aparelhagem',
  cidade TEXT,
  descricao TEXT
);

CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  descricao TEXT,
  data TEXT NOT NULL,
  horario TEXT,
  cidade TEXT NOT NULL,
  endereco TEXT,
  latitude REAL,
  longitude REAL,
  estilo TEXT,
  valor REAL DEFAULT 0,
  cartaz TEXT,
  status TEXT NOT NULL DEFAULT 'ativo',
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS evento_atracoes (
  evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  atracao_id INTEGER NOT NULL REFERENCES atracoes(id) ON DELETE CASCADE,
  PRIMARY KEY (evento_id, atracao_id)
);

CREATE TABLE IF NOT EXISTS favoritos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL UNIQUE REFERENCES eventos(id) ON DELETE CASCADE,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// ---------- Dados de exemplo (só entram se o banco estiver vazio) ----------
function dataEmDias(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const total = db.prepare('SELECT COUNT(*) AS n FROM atracoes').get().n;
if (total === 0) {
  const addAtracao = db.prepare(
    'INSERT INTO atracoes (nome, tipo, cidade, descricao) VALUES (?, ?, ?, ?)'
  );
  const a1 = addAtracao.run('Aparelhagem Estrela do Norte', 'aparelhagem', 'Belém', 'Aparelhagem de grande porte, com telão e muita luz.').lastInsertRowid;
  const a2 = addAtracao.run('DJ Marajó', 'dj', 'Belém', 'DJ de tecnobrega e eletrônico.').lastInsertRowid;
  const a3 = addAtracao.run('Aparelhagem Tropical Som', 'aparelhagem', 'Castanhal', 'Tradição nas festas do nordeste paraense.').lastInsertRowid;
  const a4 = addAtracao.run('DJ Amazônia Beat', 'dj', 'Santarém', 'Mistura ritmos da região com batida moderna.').lastInsertRowid;

  const addEvento = db.prepare(`
    INSERT INTO eventos (titulo, descricao, data, horario, cidade, endereco, latitude, longitude, estilo, valor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const liga = db.prepare('INSERT INTO evento_atracoes (evento_id, atracao_id) VALUES (?, ?)');

  const e1 = addEvento.run('Baile da Estrela', 'Noite de tecnobrega com telão, efeitos de luz e muita dança.', dataEmDias(5), '22:00', 'Belém', 'Av. Almirante Barroso, Belém', -1.4558, -48.4902, 'Tecnobrega', 30).lastInsertRowid;
  liga.run(e1, a1); liga.run(e1, a2);

  const e2 = addEvento.run('Festa na Praça', 'Festa popular ao ar livre, entrada gratuita.', dataEmDias(9), '20:00', 'Castanhal', 'Praça Central, Castanhal', -1.2939, -47.9264, 'Brega', 0).lastInsertRowid;
  liga.run(e2, a3);

  const e3 = addEvento.run('Noite Eletrônica na Orla', 'DJs convidados na orla da cidade.', dataEmDias(14), '21:00', 'Santarém', 'Orla de Santarém', -2.4431, -54.7083, 'Eletrônico', 40).lastInsertRowid;
  liga.run(e3, a4); liga.run(e3, a2);

  const e4 = addEvento.run('Arraiá de Capitão Poço', 'Quadrilhas, comidas típicas e música ao vivo.', dataEmDias(20), '19:00', 'Capitão Poço', 'Centro, Capitão Poço', -1.7478, -47.0614, 'Forró', 10).lastInsertRowid;
  liga.run(e4, a3);

  const e5 = addEvento.run('Show de Aparelhagens em Marabá', 'Encontro de aparelhagens com palco duplo.', dataEmDias(27), '22:30', 'Marabá', 'Marabá Pioneira, Marabá', -5.3686, -49.1178, 'Aparelhagem', 50).lastInsertRowid;
  liga.run(e5, a1); liga.run(e5, a3);
}

module.exports = db;
