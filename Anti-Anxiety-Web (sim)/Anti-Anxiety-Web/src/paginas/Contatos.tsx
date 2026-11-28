import { useContext, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import { useContatos } from '../hooks/useContatos'
import { numeroWhatsAppBrasil, TIPOS_RELACAO, validarContato } from '../services/emergencyContacts'
import type { ContatoEmergencia, TipoRelacao } from '../types'

export default function Contatos() {
  const { usuario } = useContext(AutenticacaoContexto)
  return usuario ? <FormularioContatos key={usuario.uid} uid={usuario.uid} /> : null
}

function FormularioContatos({ uid }: { uid: string }) {
  const { contatos, erro, carregando, salvar, excluir } = useContatos(uid)
  const [id, setId] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [tipo, setTipo] = useState<TipoRelacao>('outro')
  const [mensagem, setMensagem] = useState('')
  const [ocupado, setOcupado] = useState(false)

  function editar(contato?: ContatoEmergencia) {
    setId(contato?.id_contato ?? null)
    setNome(contato?.nome ?? '')
    setTelefone(contato?.telefone ?? '')
    setTipo(contato?.tipo_relacao ?? 'outro')
  }
  async function gravar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const validacao = validarContato(nome, telefone)
    if (!validacao.valido) { setMensagem(validacao.erro ?? 'Confira os campos.'); return }
    setOcupado(true)
    setMensagem('')
    try {
      await salvar(id, { nome: nome.trim(), telefone: telefone.trim(), tipo_relacao: tipo })
      editar()
    } catch {
      setMensagem('Não foi possível salvar o contato. Confira a conexão e as regras do Firestore.')
    } finally {
      setOcupado(false)
    }
  }
  async function apagar(contato: ContatoEmergencia) {
    if (!window.confirm('Excluir o contato de ' + contato.nome + '?')) return
    setOcupado(true)
    setMensagem('')
    try {
      await excluir(contato.id_contato)
      if (id === contato.id_contato) editar()
    } catch {
      setMensagem('Não foi possível excluir o contato.')
    } finally {
      setOcupado(false)
    }
  }
  return (
    <main className="mx-auto max-w-xl space-y-5 p-5 text-sky-900">
      <Link to="/home" className="underline">Voltar ao início</Link>
      <h1 className="text-2xl font-semibold">Contatos de emergência</h1>
      {(mensagem || erro) && <p role="alert" className="text-red-700">{mensagem || erro}</p>}
      <form onSubmit={gravar} className="grid gap-3 rounded-xl bg-sky-50 p-4">
        <label>Nome <input className="block w-full rounded border p-2" value={nome} maxLength={80} required onChange={e => setNome(e.target.value)} /></label>
        <label>Telefone com DDD <input className="block w-full rounded border p-2" type="tel" value={telefone} maxLength={24} required onChange={e => setTelefone(e.target.value)} /></label>
        <label>Relação <select className="block w-full rounded border p-2" value={tipo} onChange={e => setTipo(e.target.value as TipoRelacao)}>
          {TIPOS_RELACAO.map(({ label, value }) => <option value={value} key={value}>{label}</option>)}
        </select></label>
        <div className="flex flex-wrap gap-3">
          <button className="rounded bg-sky-700 px-4 py-2 text-white" disabled={ocupado || carregando}>{id ? 'Salvar alterações' : 'Cadastrar contato'}</button>
          {id && <button type="button" onClick={() => editar()} disabled={ocupado}>Cancelar edição</button>}
        </div>
      </form>
      <h2 className="text-lg font-semibold">Meus contatos</h2>
      {carregando ? <p role="status">Carregando contatos...</p> : !erro && !contatos.length ? <p>Nenhum contato cadastrado.</p> : null}
      <ul className="space-y-3">{contatos.map(contato => <li key={contato.id_contato} className="rounded-xl border p-3">
        <strong>{contato.nome}</strong> <span>{contato.telefone}</span>
        <div className="flex flex-wrap gap-4">
          <a href={'tel:+' + (numeroWhatsAppBrasil(contato.telefone) ?? '')}>Ligar</a>
          <button type="button" onClick={() => editar(contato)} disabled={ocupado}>Editar</button>
          <button type="button" onClick={() => apagar(contato)} disabled={ocupado}>Excluir</button>
        </div>
      </li>)}</ul>
    </main>
  )
}

