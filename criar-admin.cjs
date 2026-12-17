
const Database = require('better-sqlite3')
const bcrypt = require('bcryptjs')
const readline = require('readline/promises')

const db = new Database('./sumbe-digital.db')

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

async function criarOuActualizarAdministrador() {
  try {
    const nome = await rl.question('Nome do administrador: ')
    const utilizador = (
      await rl.question('Nome de utilizador: ')
    ).trim().toLowerCase()

    const senha = await rl.question(
      'Crie uma nova palavra-passe forte: '
    )

    if (!nome.trim() || !utilizador || senha.length < 12) {
      console.log(
        'Preencha os dados. A palavra-passe deve ter pelo menos 12 caracteres.'
      )
      return
    }

    const hash = await bcrypt.hash(senha, 12)

    const existente = db.prepare(
      'SELECT id FROM funcionarios WHERE utilizador = ?'
    ).get(utilizador)

    if (existente) {
      db.prepare(`
        UPDATE funcionarios
        SET nome = ?, senha_hash = ?, perfil = 'administrador', ativo = 1
        WHERE utilizador = ?
      `).run(nome.trim(), hash, utilizador)

      console.log('Administrador actualizado com sucesso!')
    } else {
      db.prepare(`
        INSERT INTO funcionarios (nome, utilizador, senha_hash, perfil)
        VALUES (?, ?, ?, ?)
      `).run(nome.trim(), utilizador, hash, 'administrador')

      console.log('Novo administrador criado com sucesso!')
    }

  } catch (erro) {
    console.log('Erro:', erro.message)
  } finally {
    rl.close()
    db.close()
  }
}

criarOuActualizarAdministrador()
