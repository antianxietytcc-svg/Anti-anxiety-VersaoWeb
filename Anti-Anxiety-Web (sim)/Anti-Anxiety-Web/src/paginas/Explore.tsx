import { useCallback, useContext, useRef, useState, type FormEvent } from 'react'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import Pagina, { Mensagem, botao, campo, cartao } from '../componentes/Pagina'
import { FotoEditavel } from '../componentes/FotoEditavel'
import { adicionarComentarioPost, criarPost, editarPost, excluirPost, ouvirComentariosPost, ouvirPosts, type ComentarioFirestore, type PostFirestore } from '../lib/firestore'
import { useDados } from '../hooks/useDados'
import { usePreferenciasFeed } from '../hooks/usePreferenciasFeed'
import { useFotosAutores } from '../hooks/useFotosAutores'

export default function Explore() {
  const { perfil } = useContext(AutenticacaoContexto)
  const { dados, erro, carregando } = useDados<PostFirestore[]>([], ouvirPosts)
  const feed = usePreferenciasFeed(perfil?.uid ?? '', dados)
  const fotos = useFotosAutores(feed.posts)
  const [compondo, setCompondo] = useState(false)
  const [foto, setFoto] = useState('')
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const imagem = useRef<HTMLDialogElement>(null)
  const [ampliada, setAmpliada] = useState<PostFirestore>()
  const [comentando, setComentando] = useState('')

  async function executar(acao: () => Promise<unknown>, depois?: () => void) {
    setOcupado(true); setFalha('')
    try { await acao(); depois?.() }
    catch { setFalha('Não foi possível concluir. Confira a conexão e as permissões do Firestore.') }
    finally { setOcupado(false) }
  }
  function publicar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!perfil) return
    const f = new FormData(e.currentTarget)
    const titulo = String(f.get('titulo') ?? '').trim()
    const conteudo = String(f.get('conteudo') ?? '').trim()
    if (!titulo || !conteudo) { setFalha('Preencha o título e o conteúdo.'); return }
    void executar(() => criarPost(titulo, conteudo, perfil.uid, perfil.nome, perfil.tipo_conta, foto || undefined, String(f.get('descricao') ?? '')),
      () => { setCompondo(false); setFoto('') })
  }
  return <Pagina titulo="Rede de apoio">
    <button className={botao} onClick={() => setCompondo(a => !a)}>{compondo ? 'Fechar publicação' : 'Nova publicação'}</button>
    {compondo && <form className={cartao + ' space-y-3'} onSubmit={publicar}>
      <label className="block">Título<input name="titulo" maxLength={100} required className={campo} /></label>
      <label className="block">Conteúdo<textarea name="conteudo" maxLength={1000} required className={campo} /></label>
      <FotoEditavel aoSalvar={setFoto} />
      {foto && <><img src={foto} alt="Prévia" className="w-32 rounded-lg" /><button type="button" onClick={() => setFoto('')}>Remover foto</button>
        <label className="block">Descrição acessível (opcional)<input name="descricao" className={campo} maxLength={300} /></label></>}
      <button className={botao} disabled={ocupado}>Publicar</button>
    </form>}
    <nav className="flex flex-wrap gap-2" aria-label="Filtros do feed">
      {(['recentes','salvos','ocultos'] as const).map(f => <button key={f} aria-pressed={feed.filtro === f} className="rounded bg-white px-3 py-2 capitalize aria-pressed:bg-sky-200" onClick={() => feed.setFiltro(f)}>{f}</button>)}
    </nav>
    <Mensagem erro={erro || feed.erro || falha} carregando={carregando || feed.carregando} />
    {!carregando && !feed.carregando && !feed.posts.length && <p>Nenhuma publicação para mostrar.</p>}
    {feed.posts.map(p => {
      const pref = feed.preferencias.get(p.id), avatar = fotos.get(p.autorId)
      return <article key={p.id} className={cartao + ' space-y-2'}>
        <header className="flex items-center gap-2">
          {avatar ? <img alt="" className="h-9 w-9 rounded-full object-cover" src={avatar} /> : <span className="grid h-9 w-9 place-items-center rounded-full bg-sky-100">{p.autorNome.slice(0, 1)}</span>}
          <span>{p.autorNome}{p.autorTipo === 'psicologo' ? ' · Psicólogo' : ''}</span>
        </header>
        <h2 className="font-semibold">{p.titulo}</h2><p className="whitespace-pre-wrap break-words">{p.conteudo}</p>
        {p.imagem_url && <button className="block w-full" aria-label={'Ampliar: ' + (p.imagem_descricao || 'imagem da publicação')}
          onClick={() => { setAmpliada(p); imagem.current?.showModal() }}><img src={p.imagem_url} alt={p.imagem_descricao || 'Imagem da publicação'} loading="lazy" className="mx-auto max-h-96 rounded object-contain" /></button>}
        <div className="flex flex-wrap gap-3 text-sm text-sky-800">
          <button disabled={ocupado} onClick={() => void executar(() => feed.alternar(p.id, 'salvo'))}>{pref?.salvo ? 'Remover dos salvos' : 'Salvar'}</button>
          <button disabled={ocupado} onClick={() => void executar(() => feed.alternar(p.id, 'oculto'))}>{pref?.oculto ? 'Mostrar no feed' : 'Ocultar'}</button>
          {p.autorId === perfil?.uid && <button onClick={() => {
            const titulo = window.prompt('Título da publicação', p.titulo)
            if (titulo === null) return
            const conteudo = window.prompt('Texto da publicação', p.conteudo)
            if (conteudo !== null) void executar(() => editarPost(p.id, titulo, conteudo))
          }}>Editar</button>}
          {perfil?.uid === p.autorId && <button className="text-red-700" disabled={ocupado} onClick={() => {
            if (window.confirm('Excluir esta publicação para todos?')) void executar(() => excluirPost(p.id))
          }}>Excluir</button>}
          <button onClick={() => setComentando(c => c === p.id ? '' : p.id)}>{p.qtd_comentarios ?? 0} comentários</button>
        </div>
        {comentando === p.id && perfil && <Comentarios id={p.id} uid={perfil.uid} nome={perfil.nome} />}
      </article>
    })}
    <dialog ref={imagem} className="m-auto max-h-[94vh] max-w-[94vw] rounded-xl bg-slate-900 p-4 text-white backdrop:bg-black/60">
      <button className="mb-3" onClick={() => imagem.current?.close()}>Fechar imagem</button>
      {ampliada?.imagem_url && <img src={ampliada.imagem_url} alt={ampliada.imagem_descricao || 'Imagem da publicação'} className="max-h-[75vh] object-contain" />}
    </dialog>
  </Pagina>
}
function Comentarios({ id, uid, nome }: { id: string; uid: string; nome: string }) {
  const abrir = useCallback((receber: (itens: ComentarioFirestore[]) => void, falhar: () => void) => ouvirComentariosPost(id, receber, falhar), [id])
  const { dados, erro, carregando } = useDados<ComentarioFirestore[]>([], abrir)
  const [texto, setTexto] = useState('')
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!texto.trim()) return
    setFalha(''); setOcupado(true)
    try { await adicionarComentarioPost(id, texto.trim(), uid, nome); setTexto('') }
    catch { setFalha('Não foi possível enviar o comentário.') }
    finally { setOcupado(false) }
  }
  return <section className="space-y-2 border-t pt-2">
    <Mensagem erro={erro || falha} carregando={carregando} />
    {dados.map(c => <p key={c.id} className="break-words"><strong>{c.autorNome}</strong> {c.conteudo}</p>)}
    <form className="flex gap-2" onSubmit={enviar}><input className={campo} aria-label="Comentário" value={texto} maxLength={600} onChange={e => setTexto(e.target.value)} required />
      <button className={botao} disabled={ocupado}>Enviar</button></form>
  </section>
}
