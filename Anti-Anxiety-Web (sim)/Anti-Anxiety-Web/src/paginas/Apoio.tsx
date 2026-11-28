import { escolherSomLocal, enviarSomLocal, obterSomLocal, removerSomLocal } from "../lib/somLocal"
import { useContext, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import Pagina, { Mensagem, botao, campo, cartao } from '../componentes/Pagina'
import { useContatos } from '../hooks/useContatos'
import { adicionarMensagemEmergenciaFS, atualizarPerfil } from '../lib/firestore'
import { numeroWhatsAppBrasil } from '../services/emergencyContacts'

const sons = [{ id: 'Default', nome: 'Padrão' }, { id: 'Minecraft', nome: 'Minecraft' }, { id: 'Splash', nome: 'Splash' }]
const somUrl = (id?: string) => '/sons/' + (sons.find(som => som.id === id)?.id ?? 'Default') + '.mp3'

export default function Apoio() {
  const { perfil } = useContext(AutenticacaoContexto)
  if (perfil?.tipo_conta === 'psicologo') return <Pagina titulo="Área do psicólogo">
    <nav className="grid grid-cols-2 gap-3">{[['/pacientes','Pacientes'],['/explore','Feed'],['/agenda','Agenda'],['/notas','Notas'],['/profile','Perfil'],['/chat','Conversas'],['/sobre','Sobre']].map(([rota,nome]) => <Link key={rota} className={cartao} to={rota}>{nome}</Link>)}</nav>
  </Pagina>
  return perfil ? <ApoioPaciente uid={perfil.uid} som={perfil.sonSelecionado} /> : null
}

function ApoioPaciente({ uid, som }: { uid: string; som?: string }) {
  const { contatos, carregando, erro } = useContatos(uid)
  const [aberto, setAberto] = useState(false)
  const player = useRef<HTMLAudioElement>(null)
  const [texto, setTexto] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function registrar(e: FormEvent) {
    e.preventDefault()
    if (!texto.trim()) return
    setOcupado(true); setFalha(''); setMensagem('')
    try { await adicionarMensagemEmergenciaFS(uid, texto.trim(), 'usuario'); setTexto(''); setMensagem('Registro salvo.') }
    catch { setFalha('Não foi possível salvar o registro.') }
    finally { setOcupado(false) }
  }
  return <Pagina titulo="Anti-Anxiety">
    <div className="flex flex-wrap gap-3">{[['/psicologos','Psicólogos'],['/agenda','Minha agenda'],['/contatos','Contatos'],['/sons','Sons'],['/sobre','Sobre']].map(([rota,nome]) =>
      <Link key={rota} className={cartao} to={rota}>{nome}</Link>)}</div>
    <button className={botao} onClick={() => { if (!window.confirm('Abrir seus recursos de apoio?')) return; setAberto(true); void player.current?.play().catch(() => setFalha('Toque no controle de áudio para iniciar o som.')) }}>Preciso de apoio</button>
    <audio ref={player} controls hidden={!aberto} className="w-full" src={obterSomLocal(uid) ?? somUrl(som)} />
    {aberto && <section className={cartao + ' space-y-3'}>
      <h2>Meus contatos de apoio</h2><Mensagem erro={erro || falha} carregando={carregando} />
      {!carregando && !erro && !contatos.length && <p>Nenhum contato cadastrado.</p>}
      {contatos.map(c => {
        const numero = numeroWhatsAppBrasil(c.telefone)
        return <div key={c.id_contato} className="flex flex-wrap gap-3"><strong>{c.nome}</strong>{numero && <>
          <a className="underline" href={'tel:+' + numero}>Ligar</a>
          <a className="underline" href={'https://wa.me/' + numero + '?text=' + encodeURIComponent('Oi, estou precisando de apoio agora. Você pode falar comigo?')} target="_blank" rel="noreferrer">Abrir WhatsApp</a>
        </>}</div>
      })}
      <form className="space-y-2" onSubmit={registrar}><label>Registrar como estou me sentindo<textarea value={texto} onChange={e => setTexto(e.target.value)} className={campo} required maxLength={1000} /></label>
        <button disabled={ocupado} className={botao}>Salvar registro</button></form>
      {mensagem && <p role="status">{mensagem}</p>}<button onClick={() => { player.current?.pause(); setAberto(false) }}>Fechar</button>
    </section>}
  </Pagina>
}

export function Sons() {
  const { perfil } = useContext(AutenticacaoContexto)
  const [previa, setPrevia] = useState('')
  const [erro, setErro] = useState('')
  async function selecionar(id: string) {
    if (!perfil) return
    setErro('')
    try { await atualizarPerfil(perfil.uid, { sonSelecionado: id }) }
    catch { setErro('Não foi possível salvar o som escolhido.') }
  }
  const [personalizado, setPersonalizado] = useState(() => Boolean(obterSomLocal(perfil?.uid)))
  return <Pagina titulo="Sons de apoio" voltar="/home"><Mensagem erro={erro} />
    {perfil && <section className={cartao + ' space-y-2'}>
      <h2>Som deste dispositivo</h2>
      <p>{personalizado ? 'Seu áudio será usado no botão de apoio.' : 'Escolha um áudio de até 2 MB.'}</p>
      <button className={botao} onClick={() => escolherSomLocal(arquivo => {
        setErro('')
        void enviarSomLocal(perfil.uid, arquivo).then(() => setPersonalizado(true))
          .catch(e => setErro(e instanceof Error ? e.message : 'Não foi possível salvar o áudio.'))
      })}>{personalizado ? 'Trocar áudio' : 'Adicionar áudio'}</button>
      {personalizado && <button className="ml-3" onClick={() => {
        try { removerSomLocal(perfil.uid); setPersonalizado(false) }
        catch { setErro('Não foi possível remover o áudio.') }
      }}>Remover áudio</button>}
    </section>}
    {sons.map(s => <section key={s.id} className={cartao + ' space-y-2'}><h2>{s.nome}</h2>
      <button className="mr-3" onClick={() => setPrevia(a => a === s.id ? '' : s.id)}>{previa === s.id ? 'Parar' : 'Ouvir prévia'}</button>
      <button className={botao} disabled={(perfil?.sonSelecionado || 'Default') === s.id} onClick={() => void selecionar(s.id)}>{(perfil?.sonSelecionado || 'Default') === s.id ? 'Selecionado' : 'Usar este som'}</button>
      {previa === s.id && <audio autoPlay controls src={somUrl(s.id)} className="w-full" />}
    </section>)}
  </Pagina>
}
