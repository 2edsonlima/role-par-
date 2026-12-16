const express = require('express');
const cors = require('cors');
const os = require('os');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' })); // cartaz vai em base64

// ---------- Auxiliares ----------
function hoje() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Não devolvemos o cartaz (base64) nas listagens: só um indicador.
const COLUNAS = `e.id, e.titulo, e.descricao, e.data, e.horario, e.cidade, e.endereco,
  e.latitude, e.longitude, e.estilo, e.valor, e.status, e.criado_em, e.atualizado_em,
  (e.cartaz IS NOT NULL AND e.cartaz != '') AS tem_cartaz`;

function anexarAtracoes(rows) {
  if (!rows.length) return rows;
  const ids = rows.map((r) => r.id);
  const marcas = ids.map(() => '?').join(',');
  const links = db
    .prepare(
      `SELECT ea.evento_id, a.id, a.nome, a.tipo
       FROM evento_atracoes ea JOIN atracoes a ON a.id = ea.atracao_id
       WHERE ea.evento_id IN (${marcas}) ORDER BY a.nome`
    )
    .all(...ids);
  const mapa = {};
  links.forEach((l) => {
    if (!mapa[l.evento_id]) mapa[l.evento_id] = [];
    mapa[l.evento_id].push({ id: l.id, nome: l.nome, tipo: l.tipo });
  });
  return rows.map((r) => ({ ...r, tem_cartaz: !!r.tem_cartaz, atracoes: mapa[r.id] || [] }));
}

function validarEvento(b) {
  const erros = [];
  if (!b.titulo || !String(b.titulo).trim()) erros.push('titulo');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.data || '')) erros.push('data (use AAAA-MM-DD)');
  if (!b.cidade || !String(b.cidade).trim()) erros.push('cidade');
  return erros;
}

function dadosEvento(b) {
  return {
    titulo: String(b.titulo || '').trim(),
    descricao: b.descricao ?? null,
    data: b.data,
    horario: b.horario ?? null,
    cidade: String(b.cidade || '').trim(),
    endereco: b.endereco ?? null,
    latitude: b.latitude === '' || b.latitude === undefined ? null : b.latitude,
    longitude: b.longitude === '' || b.longitude === undefined ? null : b.longitude,
    estilo: b.estilo ?? null,
    valor: Number(b.valor) || 0,
    cartaz: b.cartaz ?? null,
    status: b.status ?? null,
  };
}

function vincularAtracoes(eventoId, ids) {
  db.prepare('DELETE FROM evento_atracoes WHERE evento_id = ?').run(eventoId);
  const ins = db.prepare('INSERT OR IGNORE INTO evento_atracoes (evento_id, atracao_id) VALUES (?, ?)');
  (ids || []).forEach((id) => ins.run(eventoId, Number(id)));
}

// ---------- EVENTOS ----------
// Listagem com filtros: ?cidade=&estilo=&data=&data_inicio=&data_fim=&atracao=&q=&proximos=1&status=
app.get('/eventos', (req, res) => {
  const { cidade, estilo, data, data_inicio, data_fim, atracao, q, proximos, status } = req.query;
  const where = ['e.status = ?'];
  const params = [status || 'ativo'];

  if (cidade) { where.push('e.cidade = ? COLLATE NOCASE'); params.push(cidade); }
  if (estilo) { where.push('e.estilo LIKE ?'); params.push(`%${estilo}%`); }
  if (data) { where.push('e.data = ?'); params.push(data); }
  if (data_inicio) { where.push('e.data >= ?'); params.push(data_inicio); }
  if (data_fim) { where.push('e.data <= ?'); params.push(data_fim); }
  if (proximos === '1') { where.push('e.data >= ?'); params.push(hoje()); }
  if (q) {
    where.push('(e.titulo LIKE ? OR e.descricao LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (atracao) {
    where.push(`e.id IN (
      SELECT ea.evento_id FROM evento_atracoes ea
      JOIN atracoes a ON a.id = ea.atracao_id
      WHERE a.id = ? OR a.nome LIKE ?)`);
    params.push(Number(atracao) || 0, `%${atracao}%`);
  }

  const rows = db
    .prepare(`SELECT ${COLUNAS} FROM eventos e WHERE ${where.join(' AND ')} ORDER BY e.data, e.horario`)
    .all(...params);
  res.json(anexarAtracoes(rows));
});

app.get('/eventos/:id', (req, res) => {
  const row = db.prepare(`SELECT ${COLUNAS} FROM eventos e WHERE e.id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ erro: 'Evento não encontrado' });
  res.json(anexarAtracoes([row])[0]);
});

app.get('/eventos/:id/cartaz', (req, res) => {
  const row = db.prepare('SELECT cartaz FROM eventos WHERE id = ?').get(req.params.id);
  if (!row || !row.cartaz) return res.status(404).end();
  const m = row.cartaz.match(/^data:(.+?);base64,(.+)$/);
  if (!m) return res.status(404).end();
  res.set('Content-Type', m[1]);
  res.set('Cache-Control', 'public, max-age=300');
  res.send(Buffer.from(m[2], 'base64'));
});

// Cadastro
app.post('/eventos', (req, res) => {
  const erros = validarEvento(req.body);
  if (erros.length) return res.status(400).json({ erro: `Campos inválidos: ${erros.join(', ')}` });

  const criar = db.transaction((b) => {
    const info = db
      .prepare(
        `INSERT INTO eventos (titulo, descricao, data, horario, cidade, endereco, latitude, longitude, estilo, valor, cartaz)
         VALUES (@titulo, @descricao, @data, @horario, @cidade, @endereco, @latitude, @longitude, @estilo, @valor, @cartaz)`
      )
      .run(dadosEvento(b));
    const id = Number(info.lastInsertRowid);
    vincularAtracoes(id, b.atracoes);
    return id;
  });

  const id = criar(req.body);
  const row = db.prepare(`SELECT ${COLUNAS} FROM eventos e WHERE e.id = ?`).get(id);
  res.status(201).json(anexarAtracoes([row])[0]);
});

// Atualização
app.put('/eventos/:id', (req, res) => {
  const existe = db.prepare('SELECT id FROM eventos WHERE id = ?').get(req.params.id);
  if (!existe) return res.status(404).json({ erro: 'Evento não encontrado' });
  const erros = validarEvento(req.body);
  if (erros.length) return res.status(400).json({ erro: `Campos inválidos: ${erros.join(', ')}` });

  const atualizar = db.transaction((id, b) => {
    db.prepare(
      `UPDATE eventos SET
         titulo = @titulo, descricao = @descricao, data = @data, horario = @horario,
         cidade = @cidade, endereco = @endereco, latitude = @latitude, longitude = @longitude,
         estilo = @estilo, valor = @valor,
         cartaz = COALESCE(@cartaz, cartaz),
         status = COALESCE(@status, status),
         atualizado_em = datetime('now')
       WHERE id = @id`
    ).run({ ...dadosEvento(b), id });
    if (Array.isArray(b.atracoes)) vincularAtracoes(id, b.atracoes);
  });

  atualizar(Number(req.params.id), req.body);
  const row = db.prepare(`SELECT ${COLUNAS} FROM eventos e WHERE e.id = ?`).get(req.params.id);
  res.json(anexarAtracoes([row])[0]);
});

// ---------- ATRAÇÕES (aparelhagens e DJs) ----------
app.get('/atracoes', (req, res) => {
  const { tipo, cidade, q } = req.query;
  const where = [];
  const params = [];
  if (tipo) { where.push('tipo = ?'); params.push(tipo); }
  if (cidade) { where.push('cidade = ? COLLATE NOCASE'); params.push(cidade); }
  if (q) { where.push('nome LIKE ?'); params.push(`%${q}%`); }
  const sql = `SELECT * FROM atracoes ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY nome`;
  res.json(db.prepare(sql).all(...params));
});

app.post('/atracoes', (req, res) => {
  const { nome, tipo, cidade, descricao } = req.body;
  if (!nome || !String(nome).trim()) return res.status(400).json({ erro: 'Informe o nome' });
  const info = db
    .prepare('INSERT INTO atracoes (nome, tipo, cidade, descricao) VALUES (?, ?, ?, ?)')
    .run(String(nome).trim(), tipo === 'dj' ? 'dj' : 'aparelhagem', cidade || null, descricao || null);
  res.status(201).json(db.prepare('SELECT * FROM atracoes WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/atracoes/:id', (req, res) => {
  const existe = db.prepare('SELECT id FROM atracoes WHERE id = ?').get(req.params.id);
  if (!existe) return res.status(404).json({ erro: 'Atração não encontrada' });
  const { nome, tipo, cidade, descricao } = req.body;
  if (!nome || !String(nome).trim()) return res.status(400).json({ erro: 'Informe o nome' });
  db.prepare('UPDATE atracoes SET nome = ?, tipo = ?, cidade = ?, descricao = ? WHERE id = ?').run(
    String(nome).trim(), tipo === 'dj' ? 'dj' : 'aparelhagem', cidade || null, descricao || null, req.params.id
  );
  res.json(db.prepare('SELECT * FROM atracoes WHERE id = ?').get(req.params.id));
});

// ---------- FAVORITOS ----------
app.get('/favoritos', (req, res) => {
  const rows = db
    .prepare(`SELECT ${COLUNAS} FROM favoritos f JOIN eventos e ON e.id = f.evento_id ORDER BY e.data, e.horario`)
    .all();
  res.json(anexarAtracoes(rows));
});

app.post('/favoritos', (req, res) => {
  const { evento_id } = req.body;
  const existe = db.prepare('SELECT id FROM eventos WHERE id = ?').get(evento_id);
  if (!existe) return res.status(404).json({ erro: 'Evento não encontrado' });
  db.prepare('INSERT OR IGNORE INTO favoritos (evento_id) VALUES (?)').run(evento_id);
  res.status(201).json({ ok: true });
});

app.delete('/favoritos/:evento_id', (req, res) => {
  db.prepare('DELETE FROM favoritos WHERE evento_id = ?').run(req.params.evento_id);
  res.json({ ok: true });
});

// ---------- Início ----------
const PORTA = process.env.PORT || 3000;
app.listen(PORTA, '0.0.0.0', () => {
  console.log(`API Rolê Pará rodando na porta ${PORTA}`);
  Object.values(os.networkInterfaces()).flat().forEach((i) => {
    if (i && i.family === 'IPv4' && !i.internal) {
      console.log(`  -> use no app: http://${i.address}:${PORTA}`);
    }
  });
});
