
const express = require('express')
const Database = require('better-sqlite3')
const helmet = require('helmet')
const session = require('express-session')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const app = express()
app.use(express.static(path.join(__dirname, 'dist')))
const db = new Database(path.join(__dirname, 'sumbe-digital.db'))

const ficheiroSegredo = path.join(__dirname, '.session-secret')

if (!fs.existsSync(ficheiroSegredo)) {
  fs.writeFileSync(
    ficheiroSegredo,
    crypto.randomBytes(48).toString('hex')
  )
}

const segredoSessao = fs.readFileSync(ficheiroSegredo, 'utf8')

app.use(helmet())
app.use(express.json())

app.use(session({
  secret: segredoSessao,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 30 * 60 * 1000
  }
}))

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS funcionarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    utilizador TEXT NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    perfil TEXT NOT NULL,
    ativo INTEGER DEFAULT 1,
    criado_em TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    referencia TEXT NOT NULL UNIQUE,
    dados TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'Registado',
    criado_em TEXT DEFAULT CURRENT_TIMESTAMP
  );
`)

const adminNome = process.env.ADMIN_NOME
const adminUtilizador = process.env.ADMIN_UTILIZADOR?.trim().toLowerCase()
const adminSenha = process.env.ADMIN_SENHA

if (adminNome && adminUtilizador && adminSenha) {
  const senhaHash = bcrypt.hashSync(adminSenha, 12)

  const existente = db.prepare(
    'SELECT id FROM funcionarios WHERE utilizador = ?'
  ).get(adminUtilizador)

  if (existente) {
    db.prepare(`
      UPDATE funcionarios
      SET nome = ?, senha_hash = ?, perfil = 'Administrador', ativo = 1
      WHERE utilizador = ?
    `).run(adminNome, senhaHash, adminUtilizador)
  } else {
    db.prepare(`
      INSERT INTO funcionarios (nome, utilizador, senha_hash, perfil)
      VALUES (?, ?, ?, 'Administrador')
    `).run(adminNome, adminUtilizador, senhaHash)
  }
}
app.get('/api/estado', (req, res) => {
  res.json({
    funcionamento: 'SUMBE DIGITAL',
    baseDados: 'Ligada'
  })
})

app.post('/api/login', async (req, res) => {
  try {
    const utilizador = String(req.body.utilizador || '')
      .trim()
      .toLowerCase()

    const senha = String(req.body.senha || '')

    if (!utilizador || !senha) {
      return res.status(400).json({
        erro: 'Preencha o utilizador e a palavra-passe.'
      })
    }

    const funcionario = db.prepare(`
      SELECT id, nome, utilizador, senha_hash, perfil
      FROM funcionarios
      WHERE utilizador = ? AND ativo = 1
    `).get(utilizador)

    if (!funcionario) {
      return res.status(401).json({
        erro: 'Credenciais inválidas.'
      })
    }

    const senhaValida = await bcrypt.compare(
      senha,
      funcionario.senha_hash
    )

    if (!senhaValida) {
      return res.status(401).json({
        erro: 'Credenciais inválidas.'
      })
    }

    req.session.regenerate((erro) => {
      if (erro) {
        return res.status(500).json({
          erro: 'Não foi possível iniciar a sessão.'
        })
      }

      req.session.funcionario = {
        id: funcionario.id,
        nome: funcionario.nome,
        utilizador: funcionario.utilizador,
        perfil: funcionario.perfil
      }

      res.json({
        mensagem: 'Sessão iniciada com sucesso.',
        funcionario: req.session.funcionario
      })
    })

  } catch (erro) {
    res.status(500).json({
      erro: 'Erro interno ao iniciar sessão.'
    })
  }
})

app.get('/api/sessao', (req, res) => {
  if (!req.session.funcionario) {
    return res.status(401).json({
      autenticado: false
    })
  }

  res.json({
    autenticado: true,
    funcionario: req.session.funcionario
  })
})

app.post('/api/logout', (req, res) => {
  req.session.destroy((erro) => {
    if (erro) {
      return res.status(500).json({
        erro: 'Não foi possível terminar a sessão.'
      })
    }

    res.clearCookie('connect.sid')

    res.json({
      mensagem: 'Sessão terminada com sucesso.'
    })
  })
})

function exigirAdministrador(req, res, next) {
  if (
    !req.session.funcionario ||
    String(req.session.funcionario.perfil || '').trim().toLowerCase() !== 'administrador'
  ) {
    return res.status(401).json({
      erro: 'Acesso reservado ao administrador.'
    })
  }

  next()
}

// REGISTAR PEDIDO NA BASE DE DADOS
app.post('/api/pedidos', (req, res) => {
  try {
    const { referencia, ...dados } = req.body || {}

    if (
      typeof referencia !== 'string' ||
      !/^SD-\d{8}$/.test(referencia) ||
      !dados ||
      Object.keys(dados).length === 0
    ) {
      return res.status(400).json({
        erro: 'Dados do pedido inválidos.'
      })
    }

    db.prepare(`
      INSERT INTO pedidos (referencia, dados, estado)
      VALUES (?, ?, 'Registado')
    `).run(
      referencia,
      JSON.stringify(dados)
    )

    res.status(201).json({
      mensagem: 'Pedido guardado com sucesso.',
      referencia,
      estado: 'Registado'
    })

  } catch (erro) {
    if (erro.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        erro: 'Esta referência já está registada.'
      })
    }

    res.status(500).json({
      erro: 'Não foi possível guardar o pedido.'
    })
  }
})
// CONSULTAR ESTADO DO PEDIDO PELO CIDADÃO
app.get('/api/pedidos/:referencia', (req, res) => {
  try {
    const referencia = String(req.params.referencia || '')
      .trim()
      .toUpperCase()

    const pedido = db.prepare(`
      SELECT referencia, estado
      FROM pedidos
      WHERE referencia = ?
    `).get(referencia)

    if (!pedido) {
      return res.status(404).json({
        erro: 'Pedido não encontrado.'
      })
    }

    res.json(pedido)

  } catch (erro) {
    res.status(500).json({
      erro: 'Não foi possível consultar o pedido.'
    })
  }
})
// CONSULTAR PEDIDOS NO PAINEL ADMINISTRATIVO
app.get('/api/pedidos', exigirAdministrador, (req, res) => {
  try {
    const registos = db.prepare(`
      SELECT referencia, dados, estado, criado_em
      FROM pedidos
      ORDER BY id DESC
    `).all()

    const pedidos = registos.map(registo => ({
      ...JSON.parse(registo.dados),
      referencia: registo.referencia,
      estado: registo.estado,
      criado_em: registo.criado_em
    }))

    res.json(pedidos)

  } catch (erro) {
    res.status(500).json({
      erro: 'Não foi possível consultar os pedidos.'
    })
  }
})
// ACTUALIZAR ESTADO DE UM PEDIDO
app.patch('/api/pedidos/:referencia', exigirAdministrador, (req, res) => {
  try {
    const { referencia } = req.params
    const { estado } = req.body || {}

    const estadosPermitidos = [
      'Registado',
      'Em análise',
      'Aprovado',
      'Rejeitado',
      'Concluído'
    ]

    if (!estadosPermitidos.includes(estado)) {
      return res.status(400).json({
        erro: 'Estado inválido.'
      })
    }

    const resultado = db.prepare(`
      UPDATE pedidos
      SET estado = ?
      WHERE referencia = ?
    `).run(estado, referencia)

    if (resultado.changes === 0) {
      return res.status(404).json({
        erro: 'Pedido não encontrado.'
      })
    }

    res.json({
      mensagem: 'Estado actualizado com sucesso.',
      referencia,
      estado
    })

  } catch (erro) {
    res.status(500).json({
      erro: 'Não foi possível actualizar o estado.'
    })
  }
})
const PORT = process.env.PORT || 3001

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SUMBE DIGITAL iniciado na porta ${PORT}`)
})
