import { useCallback, useContext, useState, type FormEvent } from 'react'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import { deletarNota, ouvirNotas, salvarNota, type NotaFirestore } from '../lib/firestore'
import { useDados } from '../hooks/useDados'
import Pagina, { Mensagem, campo, botao, cartao } from '../componentes/Pagina'

export default function Notas() {
  const { perfil } = useContext(AutenticacaoContexto)
  const uid = perfil?.uid ?? ''
  const abrir = useCallback((receber: (n: NotaFirestore[]) => void, falhar: () => void) => ouvirNotas(uid, receber, falhar), [uid])
  const { dados, erro, carregando } = useDados<NotaFirestore[]>([], abrir)
  const [nota, setNota] = useState<NotaFirestore>()
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function executar(acao: () => Promise<void>) {
    setOcupado(true); setFalha('')
    try { await acao() } catch { setFalha('Não foi possível gravar a alteração.') } finally { setOcupado(false) }
  }
  function gravar(e: FormEvent) {
    e.preventDefault()
    if (!nota?.titulo.trim()) return
    void executar(async () => { await salvarNota(uid, { ...nota, titulo: nota.titulo.trim() }); setNota(undefined) })
  }
  function exportar(n: NotaFirestore) {
    const url = URL.createObjectURL(new Blob([n.titulo + '\n\n' + n.conteudo], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'nota.txt'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <Pagina titulo="Notas" voltar="/home">
    <Mensagem erro={erro || falha} carregando={carregando} />
    <button className={botao} disabled={ocupado} onClick={() => setNota({ id: crypto.randomUUID(), titulo: '', conteudo: '', pos_x: 0, pos_y: 0, cor: '#e0f2fe', conexoes: [], timestamp: Date.now(), atualizado: Date.now() })}>Nova nota</button>
    {nota && <form className={cartao + ' space-y-2'} onSubmit={gravar}>
      <label>Título<input className={campo} value={nota.titulo} required onChange={e => setNota({ ...nota, titulo: e.target.value })} /></label>
      <label>Conteúdo<textarea className={campo} value={nota.conteudo} onChange={e => setNota({ ...nota, conteudo: e.target.value })} /></label>
      <button className={botao} disabled={ocupado}>Salvar</button> <button type="button" onClick={() => setNota(undefined)}>Cancelar</button>
    </form>}
    {dados.map(n => <article key={n.id} className={cartao + ' space-y-2'}><h2 className="font-semibold">{n.titulo}</h2><p className="whitespace-pre-wrap break-words">{n.conteudo}</p>
      <div className="flex gap-4"><button onClick={() => setNota(n)}>Editar</button><button onClick={() => exportar(n)}>Exportar</button>
        <button disabled={ocupado} className="text-red-700" onClick={() => { if (window.confirm('Excluir esta nota?')) void executar(async () => { await deletarNota(uid, n.id); if (nota?.id === n.id) setNota(undefined) }) }}>Excluir</button></div>
    </article>)}
  </Pagina>
}
