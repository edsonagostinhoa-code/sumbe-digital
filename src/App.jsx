
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [pagina, setPagina] = useState('inicio')
 const [autenticado, setAutenticado] = useState(false)
const [utilizadorAdmin, setUtilizadorAdmin] = useState('')
const [senhaAdmin, setSenhaAdmin] = useState('')
const [erroLogin, setErroLogin] = useState('')
  const [pedido, setPedido] = useState(null)
  const [referenciaConsulta, setReferenciaConsulta] = useState('')
const [resultadoConsulta, setResultadoConsulta] = useState(null)
const [pesquisaPedido, setPesquisaPedido] = useState('')
const [filtroEstado, setFiltroEstado] = useState('Todos')
const [pedidos, setPedidos] = useState(() => {
const guardados = localStorage.getItem('sumbeDigitalPedidos')
  return guardados ? JSON.parse(guardados) : []
})
  function exportarPedidos() {
    const copia = JSON.stringify(pedidos, null, 2)
    const ficheiro = new Blob([copia], { type: 'application/json' })
    const endereco = URL.createObjectURL(ficheiro)
    const link = document.createElement('a')

    link.href = endereco
    link.download = 'backup-pedidos-sumbe-digital.json'
    link.click()

  setTimeout(() => URL.revokeObjectURL(endereco), 1000)
  }
    function importarPedidos(evento) {
    const ficheiro = evento.target.files[0]
    if (!ficheiro) return

    const leitor = new FileReader()

    leitor.onload = (e) => {
      try {
        const copia = JSON.parse(e.target.result)

        const copiaValida = Array.isArray(copia) &&
          copia.every(p =>
            p &&
            typeof p === 'object' &&
            typeof p.referencia === 'string' &&
            typeof p.nome === 'string' &&
            typeof p.servico === 'string' &&
            typeof p.data === 'string' &&
            typeof p.horario === 'string'
          )

        if (!copiaValida) {
          alert('Ficheiro inválido! Os pedidos actuais foram preservados.')
          return
        }

        const confirmar = window.confirm(
          'Deseja recuperar ' + copia.length +
          ' pedidos desta cópia de segurança? Os pedidos actuais serão substituídos.'
        )

        if (confirmar) {
          setPedidos(copia)
          alert('Pedidos recuperados com sucesso!')
        }
      } catch {
        alert('Ficheiro inválido ou danificado. Os pedidos actuais foram preservados.')
      }

      evento.target.value = ''
    }

    leitor.readAsText(ficheiro)
  }

const [dados, setDados] = useState({
  nome: '',
  bi: '',
  telefone: '',
  email: '',
  municipio: 'Sumbe',
  bairro: '',
  area: '',
  servico: '',
  data: '',
  horario: '',
  motivo: '',
  detalhes: {},
  documentos: []
})

useEffect(() => {
  localStorage.setItem('sumbeDigitalPedidos', JSON.stringify(pedidos))
}, [pedidos])

useEffect(() => {
  async function verificarSessao() {
    try {
      const resposta = await fetch('/api/sessao', {
        credentials: 'include'
      })

      if (!resposta.ok) return

      const sessao = await resposta.json()

      if (sessao.autenticado !== true) return

      setAutenticado(true)

      const respostaPedidos = await fetch('/api/pedidos', {
        credentials: 'include'
      })

      if (!respostaPedidos.ok) {
        throw new Error('Não foi possível carregar os pedidos.')
      }

      const listaPedidos = await respostaPedidos.json()

      setPedidos(Array.isArray(listaPedidos) ? listaPedidos : [])

    } catch (erro) {
      console.log('Erro ao verificar sessão ou carregar pedidos:', erro)
    }
  }

  verificarSessao()
}, [])


async function entrarAdmin(e) {
  e.preventDefault()
  setErroLogin('')

  try {
    const resposta = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        utilizador: utilizadorAdmin,
        senha: senhaAdmin
      })
    })

    const resultado = await resposta.json()

    if (!resposta.ok) {
      throw new Error(resultado.erro || 'Falha no acesso.')
    }

    setAutenticado(true)

    const respostaPedidos = await fetch('/api/pedidos', {
      credentials: 'include'
    })

    if (!respostaPedidos.ok) {
      throw new Error('Não foi possível carregar os pedidos.')
    }

    const listaPedidos = await respostaPedidos.json()

    setPedidos(Array.isArray(listaPedidos) ? listaPedidos : [])

    setUtilizadorAdmin('')
    setSenhaAdmin('')
    setErroLogin('')

  } catch (erro) {
    setErroLogin(erro.message)
  }
}

const catalogoServicos = {
  'Atendimento Geral': [
    'Pedido de audiência com o Administrador Municipal',
    'Pedido de reunião com a Administração Municipal',
    'Apresentação de reclamações',
    'Apresentação de sugestões',
    'Entrega de requerimentos',
    'Pedido de informações sobre serviços municipais',
    'Acompanhamento de expediente',
    'Encaminhamento de pedidos',
    'Registo de exposições e preocupações',
    'Solicitação de atendimento presencial'
  ],

  'Administração e Gestão Municipal': [
    'Informações sobre a organização municipal',
    'Pedidos de apoio administrativo',
    'Consulta de procedimentos administrativos',
    'Entrega de documentação institucional',
    'Pedidos de colaboração institucional',
    'Acompanhamento de processos administrativos',
    'Informações sobre departamentos',
    'Pedidos de esclarecimento administrativo'
  ],

  'Administração Geral': [
    'Emissão de declarações administrativas',
    'Solicitação de certidões',
    'Autenticação de documentos',
    'Pedido de comprovativos administrativos',
    'Actualização de dados cadastrais',
    'Solicitação de cópias de documentos',
    'Consulta de processos administrativos',
    'Entrega de documentos complementares',
    'Informações sobre requisitos documentais',
    'Acompanhamento de pedidos e processos'
  ],

  'Registos e Declarações': [
    'Declaração de residência',
    'Declaração de agregado familiar',
    'Declaração de pobreza',
    'Confirmação de residência',
    'Reclamações relacionadas com documentação',
    'Informações sobre registos',
    'Segunda via de declarações municipais',
    'Actualização de dados de registo',
    'Consulta do estado de pedidos',
    'Entrega de documentos para registo'
  ],

  'Urbanismo e Obras': [
    'Licença de construção',
    'Autorização para obras',
    'Vistoria de imóvel',
    'Informação sobre terrenos',
    'Alinhamento e implantação de construções',
    'Reclamação sobre construções irregulares',
    'Autorização para demolição',
    'Consulta de processos de licenciamento',
    'Fiscalização de obras',
    'Informações sobre ordenamento do território'
  ],

  'Acção Social': [
    'Pedido de apoio social',
    'Apoio a famílias vulneráveis',
    'Assistência a idosos',
    'Apoio a pessoas com deficiência',
    'Encaminhamento de casos de vulnerabilidade',
    'Apoio a crianças em situação de risco',
    'Registo de emergência social',
    'Acompanhamento social',
    'Apoio comunitário',
    'Informações sobre programas sociais'
  ],

  'Fiscalização Municipal': [
    'Fiscalização de estabelecimentos comerciais',
    'Denúncia de actividades comerciais irregulares',
    'Ocupação indevida de espaços públicos',
    'Denúncia de construções irregulares',
    'Fiscalização de obras',
    'Reclamação sobre poluição sonora',
    'Deposição irregular de resíduos',
    'Vistoria de estabelecimentos',
    'Incumprimento de normas municipais',
    'Consulta de processos de fiscalização'
  ],

  'Protecção Civil e Bombeiros': [
    'Comunicação de situações de risco',
    'Avaliação de risco em edifícios',
    'Comunicação de incêndios',
    'Apoio em situações de emergência',
    'Comunicação de inundações',
    'Vistoria preventiva',
    'Comunicação de desabamentos',
    'Sensibilização comunitária',
    'Formação em prevenção e segurança',
    'Informações sobre protecção civil'
  ]
}

const servicosDisponiveis = catalogoServicos[dados.area] || []

  const hoje = new Date().toLocaleDateString('en-CA')

 
function atualizar(campo, valor) {
  if (campo === 'area') {
    setDados({
      ...dados,
      area: valor,
      servico: '',
      detalhes: {}
    })
    return
  }

  setDados({
    ...dados,
    [campo]: valor
  })
}



async function enviarPedido(e) {
  e.preventDefault()

  try {
    const referencia = 'SD-' + Date.now().toString().slice(-8)

    const novoPedido = {
      ...dados,
      referencia
    }

    const resposta = await fetch('/api/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(novoPedido)
    })

    const resultado = await resposta.json().catch(() => ({}))

    if (!resposta.ok) {
      throw new Error(
        resultado.erro || 'Não foi possível registar o pedido.'
      )
    }

    setPedido(novoPedido)
    setPedidos(pedidosAnteriores => [
      ...pedidosAnteriores,
      novoPedido
    ])

    setPagina('confirmacao')

  } catch (erro) {
    window.alert(
      erro.message || 'Erro ao enviar o pedido. Tente novamente.'
    )
  }
}


  return (
    <div className="app">

      <header className="cabecalho">
        <div className="logo">
          <span>SUMBE</span>
          <strong>DIGITAL</strong>
        </div>
        <p>PLATAFORMA INTEGRADA DE SERVIÇOS MUNICIPAIS</p>
      </header>

      <nav className="navegacao">
        <button onClick={() => setPagina('inicio')}>Início</button>
        <button onClick={() => setPagina('servicos')}>Serviços</button>
        <button onClick={() => setPagina('marcacao')}>Marcar atendimento</button>
        <button onClick={() => setPagina('contactos')}>Contactos</button>
     <button onClick={() => setPagina('admin')}>Área Administrativa</button>

<button onClick={() => setPagina('consulta')}>Consultar Pedido</button>
<button onClick={() => setPagina('manuais')}>Manuais e Orientações</button>
      </nav>

      <main>

        {pagina === 'inicio' && (
          <section className="destaque">

           

<span style={{
  display: 'inline-block',
  color: '#FFFFFF',
  backgroundColor: 'rgba(0, 35, 75, 0.82)',
  fontSize: '15px',
  fontWeight: '800',
  letterSpacing: '1.5px',
  padding: '10px 17px',
  borderRadius: '7px',
  borderLeft: '4px solid #FACC15',
  marginBottom: '18px',
  position: 'relative',
  transform: 'translate(-55px, -30px)',
  textShadow: '0 1px 3px rgba(0,0,0,0.5)',
  boxShadow: '0 4px 12px rgba(0,0,0,0.18)'
}}>
  ADMINISTRAÇÃO MUNICIPAL DO SUMBE
</span>


            <h1 style={{
  fontSize: 'clamp(24px, 3vw, 36px)',
  lineHeight: '1.2',
  maxWidth: '520px',
  marginBottom: '14px',
  textShadow: '0 2px 5px rgba(0,0,0,0.35)'
}}>
  Os serviços municipais, mais perto de si.
</h1>

            <p>
              Aceda aos serviços, solicite atendimentos e acompanhe
              os seus pedidos de forma simples e organizada.
            </p>

           
           
            <button
              className="botao-principal"
              onClick={() => setPagina('marcacao')}
            >
              Marcar atendimento
            </button>

          </section>
        )}

        {pagina === 'servicos' && (
          <section className="conteudo">

            <h1>Os Nossos Serviços</h1>

            <p>
              Conheça as áreas de atendimento da Administração Municipal do Sumbe.
            </p>

            <div className="cartoes">

              <article>
                <img src="/imagens/atendimento-geral.jpg" alt="Atendimento Geral" />
                <h3>Atendimento Geral</h3>
                <p>Audiências, reclamações, sugestões e atendimento aos cidadãos.</p>
              </article>

              <article>
                <img src="/imagens/administracao-gestao-municipal.png" alt="Administração e Gestão Municipal" />
                <h3>Administração e Gestão Municipal</h3>
                <p>Informações institucionais e acompanhamento administrativo.</p>
              </article>

              <article>
                <img src="/imagens/administracao-geral.png" alt="Administração Geral" />
                <h3>Administração Geral</h3>
                <p>Declarações, certidões e outros procedimentos administrativos.</p>
              </article>

              <article>
                <img src="/imagens/registos-declaracoes.png" alt="Registos e Declarações" />
                <h3>Registos e Declarações</h3>
                <p>Pedidos de declarações e actualização de registos municipais.</p>
              </article>

              <article>
                <img src="/imagens/urbanismo-obras.png" alt="Urbanismo e Obras" />
                <h3>Urbanismo e Obras</h3>
                <p>Licenciamento, vistorias e acompanhamento de obras.</p>
              </article>

              <article>
                <img src="/imagens/accao-social.png" alt="Acção Social" />
                <h3>Acção Social</h3>
                <p>Apoio às famílias, idosos e pessoas em situação de vulnerabilidade.</p>
              </article>

              <article>
                <img src="/imagens/fiscalizacao-municipal.png" alt="Fiscalização Municipal" />
                <h3>Fiscalização Municipal</h3>
                <p>Fiscalização de actividades, obras e espaços públicos.</p>
              </article>

              <article>
                <img src="/imagens/protecao-civil.png" alt="Protecção Civil e Bombeiros" />
                <h3>Protecção Civil e Bombeiros</h3>
                <p>Prevenção de riscos e protecção da população.</p>
              </article>

            </div>
          </section>
        )}



      
{pagina === 'marcacao' && (
  <section className="conteudo">
    <h1>Marcação de Atendimento</h1>
    <p>Preencha os seus dados e seleccione o serviço municipal pretendido.</p>

    <form onSubmit={enviarPedido}>

      <h3>1. Dados pessoais</h3>

      <label>Nome completo</label>
      <input
        required
        value={dados.nome}
        onChange={e => atualizar('nome', e.target.value)}
        placeholder="Introduza o seu nome completo"
      />

      <label>Número do Bilhete de Identidade</label>
      <input
        required
        value={dados.bi}
        onChange={e => atualizar('bi', e.target.value)}
        placeholder="Número do seu BI"
      />

      <label>Contacto telefónico</label>
      <input
        required
        type="tel"
        value={dados.telefone}
        onChange={e => atualizar('telefone', e.target.value)}
        placeholder="Ex.: 9XXXXXXXX"
      />

      <label>Email (opcional)</label>
      <input
        type="email"
        value={dados.email}
        onChange={e => atualizar('email', e.target.value)}
        placeholder="seuemail@exemplo.com"
      />

      <label>Município</label>
      <input
        value={dados.municipio}
        readOnly
      />

      <label>Bairro de residência</label>
      <input
        required
        value={dados.bairro}
        onChange={e => atualizar('bairro', e.target.value)}
        placeholder="Indique o seu bairro"
      />

      <h3>2. Escolha do atendimento</h3>

      <label>Área municipal</label>
      <select
        required
        value={dados.area}
        onChange={e => atualizar('area', e.target.value)}
      >
        <option value="">Seleccione uma área</option>
        {Object.keys(catalogoServicos).map(area => (
          <option key={area} value={area}>{area}</option>
        ))}
      </select>

      <label>Serviço pretendido</label>
      <select
        required
        value={dados.servico}
        disabled={!dados.area}
        onChange={e => atualizar('servico', e.target.value)}
      >
        <option value="">Seleccione um serviço</option>
        {servicosDisponiveis.map(servico => (
          <option key={servico} value={servico}>{servico}</option>
        ))}
      </select>

      {dados.area && dados.servico && (
        <>
          <h3>3. Informações específicas do pedido</h3>

          {({
            'Atendimento Geral': [
              'Descrição detalhada do pedido',
              'Departamento de destino, se conhecido'
            ],
            'Administração e Gestão Municipal': [
              'Instituição ou empresa, se aplicável',
              'Cargo ou função, se aplicável',
              'Tipo de assunto administrativo',
              'Departamento de destino, se conhecido',
              'Descrição detalhada do pedido'
            ],
            'Administração Geral': [
              'Tipo de documento ou declaração pretendida',
              'Finalidade do pedido',
              'Número do processo, se existir',
              'Data de emissão do documento, se aplicável',
              'Observações adicionais'
            ],
            'Registos e Declarações': [
              'Tipo de declaração pretendida',
              'Nome completo do titular da declaração',
              'Finalidade da declaração',
              'Endereço de residência',
              'Nomes dos membros do agregado familiar, se aplicável',
              'Observações adicionais'
            ],
            'Urbanismo e Obras': [
              'Tipo de pedido ou licença',
              'Nome do proprietário ou requerente',
              'Localização do terreno ou imóvel',
              'Referência geográfica ou ponto de referência',
              'Número de identificação do imóvel ou terreno, se existir',
              'Descrição da obra ou intervenção',
              'Informações sobre projecto ou planta, se aplicável'
            ],
            'Acção Social': [
              'Tipo de apoio solicitado',
              'Composição do agregado familiar',
              'Número de pessoas dependentes',
              'Situação profissional',
              'Rendimento familiar aproximado, se necessário',
              'Descrição da situação social',
              'Existência de idosos ou pessoas com deficiência no agregado, se relevante',
              'Contacto alternativo'
            ],
            'Fiscalização Municipal': [
              'Tipo de ocorrência ou reclamação',
              'Local exacto da ocorrência',
              'Bairro e ponto de referência',
              'Estabelecimento ou responsável, se conhecido',
              'Data aproximada da ocorrência',
              'Descrição detalhada',
              'Pretende solicitar tratamento confidencial da sua identidade?'
            ],
            'Protecção Civil e Bombeiros': [
              'Tipo de ocorrência ou pedido',
              'Local da ocorrência',
              'Bairro e ponto de referência',
              'Data e hora da ocorrência, se aplicável',
              'Descrição da situação',
              'Existem pessoas em perigo?',
              'Número aproximado de pessoas afectadas, se conhecido',
              'Observações adicionais'
            ]
          }[dados.area] || []).map(campo => (
            <div key={campo}>
              <label>{campo}</label>
              <textarea
                rows="3"
                required={
                  dados.area === 'Protecção Civil e Bombeiros' &&
                  campo === 'Local da ocorrência'
                }
                value={dados.detalhes[campo] || ''}
                onChange={e => setDados({
                  ...dados,
                  detalhes: {
                    ...dados.detalhes,
                    [campo]: e.target.value
                  }
                })}
                placeholder="Preencha esta informação"
              />
            </div>
          ))}
        </>
      )}

      <h3>4. Data e horário</h3>

      <label>Data pretendida</label>
      <input
        required
        type="date"
        min={hoje}
        value={dados.data}
        onChange={e => atualizar('data', e.target.value)}
      />

      <label>Horário pretendido</label>
      <select
        required
        value={dados.horario}
        onChange={e => atualizar('horario', e.target.value)}
      >
        <option value="">Seleccione um horário</option>
        <option>08:00 - 09:00</option>
        <option>09:00 - 10:00</option>
        <option>10:00 - 11:00</option>
        <option>11:00 - 12:00</option>
        <option>13:00 - 14:00</option>
        <option>14:00 - 15:00</option>
      </select>

      <label>Observações adicionais</label>
      <textarea
        value={dados.motivo}
        onChange={e => atualizar('motivo', e.target.value)}
        placeholder="Acrescente outras informações importantes"
        rows="4"
      />

      {dados.area === 'Protecção Civil e Bombeiros' && (
        <p>
          Atenção: em caso de incêndio, acidente ou perigo imediato,
          contacte directamente os serviços de emergência. Não aguarde
          pela resposta a uma marcação online.
        </p>
      )}

      <button className="botao-principal" type="submit">
        Submeter pedido
      </button>

    </form>
  </section>
)}


        {pagina === 'confirmacao' && pedido && (
          <section className="conteudo confirmacao">
            <h1>Pedido registado nesta demonstração!</h1>
            <p>O seu formulário foi preenchido com sucesso.</p>

            <div className="referencia">
              <strong>Número de referência</strong>
              <h2>{pedido.referencia}</h2>
            </div>

            <p><strong>Nome:</strong> {pedido.nome}</p>
            <p><strong>Serviço:</strong> {pedido.servico}</p>
            <p><strong>Data pretendida:</strong> {pedido.data}</p>
            <p><strong>Horário pretendido:</strong> {pedido.horario}</p>

            <p className="aviso">
              Atenção: este é apenas um comprovativo de demonstração.
              O pedido ainda não foi enviado à Administração Municipal
              nem existe confirmação de disponibilidade.
            </p>

            <button
              className="botao-principal"
              onClick={() => {
                setDados({
                  nome: '',
                  bi: '',
                  telefone: '',
                  email: '',
                  servico: '',
                  data: '',
                  horario: '',
                  motivo: ''
                })
                setPedido(null)
                setPagina('inicio')
              }}
            >
              Voltar ao início
            </button>
          </section>
        )}

        
         {pagina === 'consulta' && (
          <section className="conteudo">
            <h1>Consultar Pedido</h1>
            <p>Introduza o número de referência para acompanhar o seu pedido.</p>

            <form
              onSubmit={(e) => {
                e.preventDefault()

                const encontrado = pedidos.find(
                  p => p.referencia.toUpperCase() === referenciaConsulta.trim().toUpperCase()
                )

                setResultadoConsulta(encontrado || false)
              }}
            >
              <label>Número de referência</label>

              <input
                required
                value={referenciaConsulta}
                onChange={e => {
                  setReferenciaConsulta(e.target.value)
                  setResultadoConsulta(null)
                }}
                placeholder="Ex.: SD-12345678"
              />

              <button className="botao-principal" type="submit">
                Consultar pedido
              </button>
            </form>

            {resultadoConsulta && (
              <div className="referencia">
                <h2>Pedido encontrado!</h2>
                <p><strong>Referência:</strong> {resultadoConsulta.referencia}</p>
                <p><strong>Nome:</strong> {resultadoConsulta.nome}</p>
                <p><strong>Serviço:</strong> {resultadoConsulta.servico}</p>
                <p><strong>Data pretendida:</strong> {resultadoConsulta.data}</p>
                <p><strong>Horário:</strong> {resultadoConsulta.horario}</p>
        <p><strong>Estado do pedido:</strong> {resultadoConsulta.estado || 'Registado'}</p>
              </div>
            )}

            {resultadoConsulta === false && (
              <p>Não foi encontrado nenhum pedido com essa referência.</p>
            )}
          </section>
        )}

        
        {pagina === 'admin' && (
         <section className="conteudo">
                      {!autenticado ? (
              <>
                <h1>Acesso Administrativo</h1>
                <p>Introduza a palavra-passe para entrar no painel.</p>

              
<form onSubmit={entrarAdmin}>

  <label>Nome de utilizador</label>
  <input
    type="text"
    value={utilizadorAdmin}
    onChange={e => setUtilizadorAdmin(e.target.value)}
    placeholder="Introduza o nome de utilizador"
    required
  />

  <label>Palavra-passe</label>
  <input
    type="password"
    value={senhaAdmin}
    onChange={e => setSenhaAdmin(e.target.value)}
    placeholder="Introduza a palavra-passe"
    required
  />

  {erroLogin && (
    <p style={{ color: '#dc2626', fontWeight: 'bold' }}>
      {erroLogin}
    </p>
  )}

  <button className="botao-principal" type="submit">
    Entrar
  </button>

</form>

              </>
            ) : (
                         <>
              <h1>Área Administrativa</h1>
 <button
  type="button"
  onClick={async () => {
    try {
      const resposta = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include'
      })

      if (!resposta.ok) {
        window.alert('Não foi possível terminar a sessão.')
        return
      }

      setAutenticado(false)
      setPagina('inicio')

    } catch (erro) {
      window.alert('Não foi possível contactar o servidor.')
    }
  }}
  style={{
    backgroundColor: '#dc2626',
    color: '#ffffff',
    padding: '12px 24px',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    fontSize: '15px',
    cursor: 'pointer',
    marginBottom: '20px',
    boxShadow: '0 3px 8px rgba(0,0,0,0.2)'
  }}
>
  Terminar Sessão
</button>                                                         
            <p>Painel de gestão dos pedidos de atendimento do SUMBE DIGITAL.</p>

            <div className="referencia">
              <h2>Gestão de Pedidos</h2>
   <button
  type="button"
  onClick={exportarPedidos}
  style={{
    backgroundColor: '#FACC15',
    color: '#422006',
    padding: '12px 20px',
    border: '2px solid #EAB308',
    borderRadius: '9px',
    fontWeight: 'bold',
    fontSize: '14px',
    cursor: 'pointer',
    margin: '10px 8px 10px 0',
    boxShadow: '0 3px 7px rgba(0,0,0,0.12)'
  }}
>
  ⬇ Descarregar Cópia de Segurança
</button>
                 <input
                type="file"
                accept=".json,application/json"
                onChange={importarPedidos}
                style={{ display: 'none' }}
                id="importar-backup"
              />

<label
  htmlFor="importar-backup"
  style={{
    display: 'inline-block',
    backgroundColor: '#003B8E',
    color: '#FFFFFF',
    padding: '12px 20px',
    border: '2px solid #002B66',
    borderRadius: '9px',
    fontWeight: 'bold',
    fontSize: '14px',
    cursor: 'pointer',
    margin: '10px 8px 10px 0',
    boxShadow: '0 3px 7px rgba(0,0,0,0.15)'
  }}
>
  ⬆ Importar Cópia de Segurança
</label>

              
    <select
  value={filtroEstado}
  onChange={e => setFiltroEstado(e.target.value)}
  style={{
    backgroundColor: '#DBEAFE',
    color: '#1E3A8A',
    padding: '12px',
    border: '2px solid #60A5FA',
    borderRadius: '9px',
    fontWeight: 'bold',
    fontSize: '14px',
    cursor: 'pointer',
    margin: '10px 8px 10px 0'
  }}
>
  <option value="Todos">Todos os estados</option>
  <option value="Registado">Registado</option>
  <option value="Em análise">Em análise</option>
  <option value="Aprovado">Aprovado</option>
  <option value="Rejeitado">Rejeitado</option>
  <option value="Concluído">Concluído</option>
</select>
           <input
  type="text"
  placeholder="🔎 Pesquisar pedido pelo nome ou referência..."
  value={pesquisaPedido}
  onChange={e => setPesquisaPedido(e.target.value)}
  style={{
    backgroundColor: '#F0FDFA',
    color: '#134E4A',
    padding: '13px 15px',
    border: '2px solid #14B8A6',
    borderRadius: '9px',
    fontSize: '14px',
    width: '100%',
    maxWidth: '450px',
    margin: '10px 0',
    outline: 'none'
  }}
/>
       
</div>  
  
<div className="painel-indicadores" style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '20px',
  marginTop: '24px'
}}>

  {[
    { titulo: 'Total de pedidos', numero: pedidos.length, simbolo: '▦', cores: ['#123D72', '#1E5AA0'] },
    { titulo: 'Registados', numero: pedidos.filter(p => (p.estado || 'Registado') === 'Registado').length, simbolo: '✓', cores: ['#075B46', '#087F5B'] },
    { titulo: 'Em análise', numero: pedidos.filter(p => p.estado === 'Em análise').length, simbolo: '◷', cores: ['#854D0E', '#A16207'] },
    { titulo: 'Aprovados', numero: pedidos.filter(p => p.estado === 'Aprovado').length, simbolo: '★', cores: ['#51258A', '#7138B8'] },
    { titulo: 'Rejeitados', numero: pedidos.filter(p => p.estado === 'Rejeitado').length, simbolo: '×', cores: ['#8B2635', '#B83245'] },
    { titulo: 'Concluídos', numero: pedidos.filter(p => p.estado === 'Concluído').length, simbolo: '✓✓', cores: ['#07566B', '#087E91'] }
  ].map((item, indice) => (
    <div key={indice} className="cartao-indicador" style={{
      background: `linear-gradient(135deg, ${item.cores[0]}, ${item.cores[1]})`,
      color: '#FFFFFF',
      borderRadius: '18px',
      padding: '22px',
      minHeight: '145px',
      boxShadow: '0 8px 22px rgba(0,0,0,0.16)',
      border: '1px solid rgba(255,255,255,0.2)'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h3 style={{ color: '#EAF2FF', fontSize: '15px', margin: 0 }}>
          {item.titulo}
        </h3>
        <span style={{ fontSize: '25px', fontWeight: 'bold' }}>
          {item.simbolo}
        </span>
      </div>

      <p style={{
        color: '#FFFFFF',
        fontSize: '38px',
        fontWeight: '800',
        margin: '22px 0 8px'
      }}>
        {item.numero}
      </p>

      <div style={{
        height: '4px',
        width: '45px',
        background: 'rgba(255,255,255,0.75)',
        borderRadius: '10px'
      }} />
    </div>
  ))}

</div>


            {pedidos.length === 0 ? (
              <p>Ainda não existem pedidos registados.</p>
            ) : (
              pedidos
 .filter(p => {
  const correspondePesquisa =
    p.nome.toLowerCase().includes(pesquisaPedido.toLowerCase()) ||
    p.referencia.toLowerCase().includes(pesquisaPedido.toLowerCase())

  const correspondeEstado =
    filtroEstado === 'Todos' ||
    (p.estado || 'Registado') === filtroEstado

  return correspondePesquisa && correspondeEstado
})
  .map((p, indice) => (
                <div className="cartao-pedido" key={p.referencia}>
                  <h3>Pedido {indice + 1}</h3>
                  <p><strong>Referência:</strong> {p.referencia}</p>
                  <p><strong>Nome:</strong> {p.nome}</p>
                  <p><strong>Serviço:</strong> {p.servico}</p>
                  <p><strong>Data:</strong> {p.data}</p>
                  <p><strong>Horário:</strong> {p.horario}</p>
                  <p><strong>BI:</strong> {p.bi || 'Não informado'}</p>
<p><strong>Telefone:</strong> {p.telefone || 'Não informado'}</p>
<p><strong>E-mail:</strong> {p.email || 'Não informado'}</p>
<p><strong>Motivo:</strong> {p.motivo || 'Não informado'}</p>
                  <p><strong>Estado do pedido:</strong></p>
                 <select
  value={p.estado || 'Registado'}
  onChange={async (e) => {
    const novoEstado = e.target.value

    try {
      const resposta = await fetch(
        `/api/pedidos/${encodeURIComponent(p.referencia)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            estado: novoEstado
          })
        }
      )

      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(resultado.erro || 'Não foi possível actualizar o estado.')
      }

      setPedidos(pedidosAnteriores =>
        pedidosAnteriores.map(item =>
          item.referencia === p.referencia
            ? { ...item, estado: novoEstado }
            : item
        )
      )

    } catch (erro) {
      window.alert(erro.message)
    }
  }}
>
                    <option value="Registado">Registado</option>
                    <option value="Em análise">Em análise</option>
                    <option value="Aprovado">Aprovado</option>
                    <option value="Rejeitado">Rejeitado</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                   <button
  type="button"
  onClick={() => {
    const confirmar = window.confirm('Tem a certeza de que deseja eliminar este pedido?')

    if (confirmar) {
      setPedidos(pedidos.filter(item => item.referencia !== p.referencia))
    }
  }}
>
  Eliminar Pedido
</button>
                </div>
              ))
            )}
                          </>
                              )}
          </section>
        )}
{pagina === 'manuais' && (
  <section className="conteudo manuais-lista">
    <h1>Manuais e Orientações</h1>
    <p>
      Consulte as orientações para utilizar correctamente
      o SUMBE DIGITAL.
    </p>

    <article className="cartao">
      <h2>1. Manual do Cidadão</h2>
      <p><strong>Como utilizar a plataforma:</strong></p>
      <ol>
        <li>Aceda à página inicial do SUMBE DIGITAL.</li>
        <li>Entre na área de Serviços para consultar os serviços disponíveis.</li>
        <li>Seleccione o serviço municipal pretendido.</li>
        <li>Preencha o formulário com os seus dados pessoais.</li>
        <li>Escolha a data e o horário pretendidos, quando disponíveis.</li>
        <li>Submeta o pedido e guarde a referência apresentada.</li>
        <li>Utilize a referência na opção Consultar Pedido para acompanhar o processo.</li>
      </ol>
      <p>
        <strong>Importante:</strong> A submissão do pedido não significa
        confirmação automática do atendimento.
      </p>
    </article>

    <article className="cartao">
      <h2>2. Manual dos Funcionários</h2>
      <p><strong>Orientações de trabalho:</strong></p>
      <ol>
        <li>Aceder à área administrativa com as credenciais autorizadas.</li>
        <li>Consultar os pedidos recebidos.</li>
        <li>Analisar os dados e as informações apresentadas pelo cidadão.</li>
        <li>Verificar os documentos necessários, quando aplicável.</li>
        <li>Acompanhar o estado de cada pedido.</li>
        <li>Prestar informações ao cidadão pelos canais institucionais.</li>
      </ol>
      <p>
        Os funcionários devem actuar com responsabilidade,
        respeito, organização e confidencialidade.
      </p>
    </article>

    <article className="cartao">
      <h2>3. Manual de Administração e Gestão</h2>
      <p><strong>Orientações para a gestão da plataforma:</strong></p>
      <ol>
        <li>Administrar os serviços e departamentos municipais.</li>
        <li>Organizar os acessos e as permissões dos funcionários.</li>
        <li>Acompanhar os pedidos e o funcionamento dos serviços.</li>
        <li>Actualizar as informações institucionais.</li>
        <li>Verificar o funcionamento geral da plataforma.</li>
        <li>Garantir que as alterações sejam autorizadas pela Administração.</li>
      </ol>
      <p>
        A gestão definitiva deverá respeitar as normas e orientações
        da Administração Municipal do Sumbe.
      </p>
    </article>
<article className="cartao">
  <h2>4. Regras de Funcionamento dos Pedidos e Atendimentos</h2>

  <h3>Recepção dos pedidos</h3>
  <p>
    Todos os pedidos submetidos pelos cidadãos devem ser
    registados e identificados através de uma referência.
  </p>

  <h3>Análise dos pedidos</h3>
  <p>
    Os funcionários responsáveis devem analisar as informações
    apresentadas e verificar os requisitos necessários para
    cada serviço municipal.
  </p>

  <h3>Encaminhamento</h3>
  <p>
    Cada pedido deve ser encaminhado ao departamento ou serviço
    competente para a respectiva apreciação.
  </p>

  <h3>Decisão e resposta</h3>
  <p>
    Após a análise, o pedido poderá ser aprovado, recusado,
    encaminhado ou considerado incompleto, conforme as regras
    aplicáveis ao serviço.
  </p>

  <h3>Acompanhamento pelo cidadão</h3>
  <p>
    O cidadão poderá utilizar a referência do pedido para
    consultar o estado do processo na plataforma.
  </p>

  <h3>Pedidos incompletos e atrasos</h3>
  <p>
    Quando faltarem informações ou documentos, o cidadão deverá
    ser informado sobre os elementos necessários. Eventuais
    atrasos deverão ser acompanhados pelo serviço responsável.
  </p>

  <h3>Responsabilidade institucional</h3>
  <p>
    A decisão final sobre os pedidos e a confirmação dos
    atendimentos competem aos serviços autorizados da
    Administração Municipal.
  </p>
</article>
<article className="cartao">
  <h2>5. Segurança e Protecção de Dados</h2>

  <h3>Confidencialidade</h3>
  <p>
    As informações pessoais dos cidadãos devem ser tratadas
    com confidencialidade e utilizadas exclusivamente para
    as finalidades dos serviços solicitados.
  </p>

  <h3>Protecção dos documentos</h3>
  <p>
    Os documentos apresentados pelos cidadãos devem ser
    protegidos contra consulta, utilização ou divulgação
    não autorizada.
  </p>

  <h3>Acesso autorizado</h3>
  <p>
    O acesso às informações deverá ser limitado aos
    funcionários devidamente autorizados, de acordo com
    as respectivas responsabilidades.
  </p>

  <h3>Utilização responsável</h3>
  <p>
    Os dados não devem ser utilizados para fins pessoais,
    comerciais ou diferentes daqueles para os quais foram
    recolhidos.
  </p>

  <h3>Conservação e eliminação</h3>
  <p>
    Os dados deverão ser conservados pelo período legalmente
    aplicável e eliminados de forma adequada quando deixar
    de existir fundamento para a sua conservação.
  </p>

  <h3>Prevenção de acessos não autorizados</h3>
  <p>
    A plataforma deverá adoptar medidas técnicas e
    administrativas para prevenir acessos indevidos,
    perdas ou alterações não autorizadas.
  </p>

  <h3>Responsabilidade institucional</h3>
  <p>
    A Administração Municipal deverá definir e supervisionar
    as regras de protecção de dados, em conformidade com
    a legislação aplicável em Angola.
  </p>
</article>
    <p>
      <strong>Nota:</strong> Estes manuais apresentam orientações
      de funcionamento propostas e estão sujeitos à validação
      institucional.
    </p>
  </section>
)}
           {pagina === 'contactos' && (
          <section className="conteudo">
            <h1>Contactos</h1>
            <p>Administração Municipal do Sumbe</p>
            <p>Sumbe, Província do Cuanza Sul – Angola.</p>
            <p>Os contactos oficiais serão adicionados após validação.</p>
          </section>
        )}

      </main>

      <footer>
        <strong>SUMBE DIGITAL</strong>
        <p>
          Modernização dos serviços públicos. Mais proximidade,
          transparência e eficiência.
        </p>
        <small>
          Projeto demonstrativo — sujeito à validação institucional.
        </small>
      </footer>

    </div>
  )
}

export default App
