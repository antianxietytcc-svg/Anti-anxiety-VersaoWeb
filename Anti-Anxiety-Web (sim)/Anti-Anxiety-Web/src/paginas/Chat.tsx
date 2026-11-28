import { useCallback, useContext, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import Pagina, { Mensagem, botao, campo, cartao } from '../componentes/Pagina'
import { FotoEditavel } from '../componentes/FotoEditavel'
import { db } from '../lib/firebase'
import { criarAgendamento, editarMensagem, enviarMensagem, garantirChat, getPaciente, listarPacientes, listarPsicologos, ouvirChatsDoutor, ouvirChatsPaciente, ouvirMensagens, type ChatFirestore, type MensagemFirestore, type PerfilFirestore } from '../lib/firestore'
import { useDados } from '../hooks/useDados'

export default function Chat() {
  const { perfil } = useContext(AutenticacaoContexto)
  const abrir = useCallback((receber: (lista: ChatFirestore[]) => void, falhar: () => void) => {
    if (!perfil?.email) { receber([]); return () => {} }
    return (perfil.tipo_conta === 'psicologo' ? ouvirChatsDoutor : ouvirChatsPaciente)(perfil.email, receber, falhar)
  }, [perfil?.email, perfil?.tipo_conta])
  const { dados, erro, carregando } = useDados<ChatFirestore[]>([], abrir)
  return <Pagina titulo="Conversas">
    <Link className={botao} to={perfil?.tipo_conta === 'psicologo' ? '/pacientes' : '/psicologos'}>Nova conversa</Link>
    <Mensagem erro={erro} carregando={carregando} />
    {!carregando && !erro && !dados.length && <p>Nenhuma conversa ainda.</p>}
    {dados.map(c => <Link key={c.chatId} className={cartao + ' block'} to={'/chat/' + encodeURIComponent(c.chatId)}>
      <strong>{perfil?.tipo_conta === 'psicologo' ? c.pacienteNome : c.psicoNome}</strong><p>{c.ultimaMensagem}</p>
    </Link>)}
  </Pagina>
}
type Pessoa = Pick<PerfilFirestore,'uid'|'nome'|'email'> & Partial<PerfilFirestore>
export function Diretorio({ pacientes = false }: { pacientes?: boolean }) {
  const { perfil } = useContext(AutenticacaoContexto)
  const [dados, setDados] = useState<Pessoa[]>([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [busca, setBusca] = useState('')
  const navigate = useNavigate()
  useEffect(() => {
    let ativa = true
    setCarregando(true); setErro('')
    const consulta: Promise<Pessoa[]> = pacientes ? listarPacientes() : listarPsicologos()
    consulta.then(lista => { if (ativa) setDados(lista) })
      .catch(() => { if (ativa) setErro('Não foi possível abrir a lista.') })
      .finally(() => { if (ativa) setCarregando(false) })
    return () => { ativa = false }
  }, [pacientes])
  async function iniciar(outro: Pessoa) {
    if (!perfil) return
    setErro('')
    try {
      const id = pacientes ? await garantirChat(perfil.email, perfil.nome, outro.email, outro.nome)
        : await garantirChat(outro.email, outro.nome, perfil.email, perfil.nome)
      navigate('/chat/' + encodeURIComponent(id))
    } catch { setErro('Não foi possível abrir a conversa.') }
  }
  return <Pagina titulo={pacientes ? 'Pacientes' : 'Psicólogos'} voltar="/home">
    <input placeholder="Buscar por nome ou especialidade" aria-label="Buscar" className={campo} value={busca} onChange={e => setBusca(e.target.value)} />
    <Mensagem erro={erro} carregando={carregando} />
    {dados.filter(p => p.uid !== perfil?.uid && !p.ocultar_perfil && [p.ocultar_nome ? '' : p.nome, p.especialidade].join(' ').toLowerCase().includes(busca.trim().toLowerCase())).map(p => <article key={p.uid} className={cartao + ' space-y-2'}>
      {p.foto_url && !p.ocultar_foto && <img alt="" className="h-12 w-12 rounded-full object-cover" src={p.foto_url} />}
      <h2 className="font-semibold">{p.ocultar_nome ? 'Perfil reservado' : p.nome}</h2>
      {p.especialidade && <p>{p.especialidade}</p>}{p.descricao && <p>{p.descricao}</p>}
      {!p.restringir_mensagens && <button className={botao} onClick={() => void iniciar(p)}>Conversar</button>}
      {!pacientes && perfil?.tipo_conta === 'paciente' && <Link className="ml-3 underline" to={'/psicologos/' + encodeURIComponent(p.uid)}>Avaliar ou agendar</Link>}
    </article>)}
  </Pagina>
}

export function Conversa() {
  const { id = '' } = useParams()
  const { perfil } = useContext(AutenticacaoContexto)
  const [texto, setTexto] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [sessao, setSessao] = useState('')
  const abrirChat = useCallback((receber: (chat: ChatFirestore | null) => void, falhar: () => void) =>
    onSnapshot(doc(db, 'chats', id), snap => receber(snap.exists() ? snap.data() as ChatFirestore : null), falhar), [id])
  const abrirMensagens = useCallback((receber: (lista: MensagemFirestore[]) => void, falhar: () => void) =>
    ouvirMensagens(id, receber, falhar), [id])
  const chat = useDados<ChatFirestore | null>(null, abrirChat)
  const msgs = useDados<MensagemFirestore[]>([], abrirMensagens)
  const profissional = perfil?.tipo_conta === 'psicologo'

  async function enviar(uri?: string) {
    if (!perfil || ocupado || (!uri && !texto.trim())) return
    setErroAcao(''); setOcupado(true)
    try {
      await enviarMensagem(id, uri ? 'Imagem' : texto.trim(), perfil.email, perfil.nome, uri ? 'imagem' : 'texto', uri)
      if (!uri) setTexto('')
    } catch { setErroAcao('Não foi possível enviar a mensagem.') }
    finally { setOcupado(false) }
  }
  async function agendar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!perfil || !chat.dados || ocupado) return
    const form = new FormData(e.currentTarget)
    setOcupado(true); setErroAcao('')
    try {
      const paciente = await getPaciente(chat.dados.pacienteEmail)
      if (!paciente) throw new Error('Paciente ausente')
      const data = String(form.get('data')).split('-').reverse().join('/')
      await criarAgendamento(paciente.uid, paciente.nome, perfil.uid, perfil.nome, data, String(form.get('hora')))
      setSessao('')
    } catch { setErroAcao('Não foi possível agendar a sessão.') }
    finally { setOcupado(false) }
  }
  const nome = profissional ? chat.dados?.pacienteNome : chat.dados?.psicoNome
  return <Pagina titulo={nome || 'Conversa'} voltar={profissional ? '/home' : '/chat'}>
    <Mensagem erro={chat.erro || msgs.erro || erroAcao} carregando={chat.carregando || msgs.carregando} />
    {!chat.carregando && !chat.erro && !chat.dados && <p>Conversa indisponível.</p>}
    {chat.dados && profissional && <div className="flex flex-wrap gap-3">
      <button className={botao} onClick={() => setSessao('agenda')}>Agendar sessão</button>
      <button onClick={() => setSessao('áudio')}>Simular chamada de áudio</button><button onClick={() => setSessao('vídeo')}>Simular chamada de vídeo</button>
    </div>}
    {sessao && sessao !== 'agenda' && <section className={cartao}><p>Simulação de chamada de {sessao}</p><button onClick={() => setSessao('')}>Encerrar</button></section>}
    {sessao === 'agenda' && <form className={cartao + ' space-y-2'} onSubmit={agendar}>
      <label className="block">Data<input required name="data" type="date" className={campo} /></label>
      <label className="block">Horário<input required name="hora" type="time" className={campo} /></label>
      <button className={botao} disabled={ocupado}>Agendar</button> <button type="button" onClick={() => setSessao('')}>Cancelar</button>
    </form>}
    <section className="space-y-2" aria-label="Mensagens">{msgs.dados.map(m => <article key={m.id} className={cartao + (m.autorEmail === perfil?.email ? ' ml-8' : ' mr-8')}>
      <p className="text-sm font-semibold">{m.autorNome} · {m.hora}</p><p className="whitespace-pre-wrap break-words">{m.texto}</p>
      {m.tipo === "texto" && m.autorEmail === perfil?.email && <button onClick={() => {
        const novo = window.prompt("Editar mensagem", m.texto)
        if (novo === null || novo.trim() === m.texto) return
        setErroAcao("")
        void editarMensagem(id, m.id, novo).catch(() => setErroAcao("Não foi possível editar a mensagem."))
      }}>Editar</button>}
      {m.tipo === 'imagem' && m.media_url && <img className="max-h-72 rounded" alt="Imagem da conversa" src={m.media_url} />}
    </article>)}</section>
    {chat.dados && <><form className="flex gap-2" onSubmit={e => { e.preventDefault(); void enviar() }}>
      <input className={campo} aria-label="Mensagem" value={texto} maxLength={2000} onChange={e => setTexto(e.target.value)} />
      <button className={botao} disabled={ocupado || !texto.trim()}>Enviar</button>
    </form><FotoEditavel rotulo="Anexar imagem" aoSalvar={uri => { void enviar(uri) }} /></>}
  </Pagina>
}
