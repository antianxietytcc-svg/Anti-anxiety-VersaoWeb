import { useCallback, useContext, useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import { atualizarStatusAgendamento, avaliarPsicologo, criarAgendamento, getPerfil, listarAvaliacoes, ouvirAgendamentosPaciente, ouvirAgendamentosPsicologo, type AgendamentoFirestore, type PerfilFirestore, type AvaliacaoFirestore } from '../lib/firestore'
import { useDados } from '../hooks/useDados'
import Pagina, { Mensagem, botao, campo, cartao } from '../componentes/Pagina'

export default function Agenda() {
  const { perfil } = useContext(AutenticacaoContexto)
  const uid = perfil?.uid
  const psicologo = perfil?.tipo_conta === 'psicologo'
  const [tentativa, tentar] = useState(0)
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const abrir = useCallback((receber: (a: AgendamentoFirestore[]) => void, falhar: () => void) => {
    if (!uid) { receber([]); return () => {} }
    return (psicologo ? ouvirAgendamentosPsicologo : ouvirAgendamentosPaciente)(uid, receber, falhar)
  }, [uid, psicologo, tentativa])
  const { dados, erro, carregando } = useDados<AgendamentoFirestore[]>([], abrir)
  async function atualizar(id: string, status: AgendamentoFirestore['status']) {
    setFalha(''); setOcupado(true)
    try { await atualizarStatusAgendamento(id, status) }
    catch { setFalha('Não foi possível atualizar o agendamento.') }
    finally { setOcupado(false) }
  }
  return <Pagina titulo="Agenda" voltar="/home">
    <Mensagem erro={erro || falha} carregando={carregando} />
    {erro && <button className={botao} onClick={() => tentar(n => n + 1)}>Tentar novamente</button>}
    {!carregando && !erro && !dados.length && <p>Nenhum agendamento ainda.</p>}
    {dados.map(a => <article key={a.id} className={cartao}>
      <strong>{psicologo ? a.pacienteNome : a.psicoNome}</strong>
      <p>{a.data} às {a.horario} · {a.status}</p>
      {psicologo && a.status === 'pendente' && <div className="mt-2 flex gap-3">
        <button disabled={ocupado} className={botao} onClick={() => void atualizar(a.id, 'confirmado')}>Confirmar</button>
        <button disabled={ocupado} onClick={() => void atualizar(a.id, 'cancelado')}>Cancelar</button>
      </div>}
    </article>)}
  </Pagina>
}

export function Profissional() {
  const { uid = '' } = useParams()
  const { perfil } = useContext(AutenticacaoContexto)
  const [prof, setProf] = useState<PerfilFirestore>()
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoFirestore[]>([])
  const [erro, setErro] = useState('')
  const [status, setStatus] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    let ativo = true
    setCarregando(true); setProf(undefined); setErro('')
    Promise.all([getPerfil(uid), listarAvaliacoes(uid)])
      .then(([p, lista]) => { if (ativo) { setProf(p?.tipo_conta === 'psicologo' && !p.ocultar_perfil ? p : undefined); setAvaliacoes(lista) } })
      .catch(() => { if (ativo) setErro('Não foi possível abrir o perfil.') })
      .finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [uid])
  async function enviar(e: FormEvent<HTMLFormElement>, tipo: 'agenda' | 'avaliacao') {
    e.preventDefault()
    if (!perfil || !prof || perfil.tipo_conta !== 'paciente') return
    const form = e.currentTarget, f = new FormData(form)
    setErro(''); setStatus(''); setOcupado(true)
    try {
      if (tipo === 'agenda') {
        await criarAgendamento(perfil.uid, perfil.nome, prof.uid, prof.nome, String(f.get('data')).split('-').reverse().join('/'), String(f.get('hora')))
        setStatus('Agendamento solicitado.')
      } else {
        const r = await avaliarPsicologo(prof.uid, perfil.uid, perfil.nome, Number(f.get('estrelas')), String(f.get('comentario') || ''))
        if (!r.sucesso) throw new Error(r.erro)
        setAvaliacoes(await listarAvaliacoes(prof.uid)); setStatus('Avaliação salva.')
      }
      form.reset()
    } catch { setErro('Não foi possível concluir. Confira a conexão e as permissões.') }
    finally { setOcupado(false) }
  }
  return <Pagina titulo={prof && !prof.ocultar_nome ? prof.nome : 'Perfil do psicólogo'} voltar="/psicologos">
    <Mensagem erro={erro} carregando={carregando} />{status && <p role="status">{status}</p>}
    {!carregando && !prof && !erro && <p>Perfil indisponível.</p>}
    {prof && <>
      <section className={cartao}>{prof.foto_url && !prof.ocultar_foto && <img src={prof.foto_url} alt="" className="size-20 rounded-full object-cover" />}
        <p>{prof.especialidade}</p><p>{prof.descricao}</p>
        {avaliacoes.length > 0 && <p>{(avaliacoes.reduce((a,b) => a + b.estrelas, 0) / avaliacoes.length).toFixed(1)} / 5 em {avaliacoes.length} avaliações</p>}
      </section>
      {perfil?.tipo_conta === 'paciente' && <>
        {prof.disponivel !== false && <form className={cartao + ' space-y-2'} onSubmit={e => void enviar(e, 'agenda')}>
          <label>Data<input type="date" required name="data" className={campo} /></label>
          <label>Horário<input type="time" required name="hora" className={campo} /></label>
          <button disabled={ocupado} className={botao}>Solicitar horário</button>
        </form>}
        <form className={cartao + ' space-y-2'} onSubmit={e => void enviar(e, 'avaliacao')}>
          <label>Avaliação<select name="estrelas" className={campo}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label>
          <label>Comentário opcional<textarea name="comentario" maxLength={500} className={campo} /></label>
          <button disabled={ocupado} className={botao}>Avaliar</button>
        </form>
      </>}
    </>}
  </Pagina>
}
