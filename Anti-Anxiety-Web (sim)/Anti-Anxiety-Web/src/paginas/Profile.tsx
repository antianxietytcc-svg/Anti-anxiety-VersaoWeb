import { useContext, useState, type FormEvent } from 'react'
import { signOut } from 'firebase/auth'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import { auth } from '../lib/firebase'
import { atualizarPerfil, alterarEmail, alterarSenha } from '../lib/firestore'
import Pagina, { Mensagem, botao, campo, cartao } from '../componentes/Pagina'
import { FotoEditavel } from '../componentes/FotoEditavel'

export default function Profile() {
  const { perfil } = useContext(AutenticacaoContexto)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [ocupado, setOcupado] = useState(false)
  if (!perfil) return null
  const { uid, tipo_conta } = perfil
  async function salvar(acao: () => Promise<void>) {
    setErro(''); setOk(''); setOcupado(true)
    try { await acao(); setOk('Alteração salva.') }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível salvar.') }
    finally { setOcupado(false) }
  }
  function editar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget), nome = String(f.get('nome') || '').trim()
    if (!nome) { setErro('Informe o nome.'); return }
    void salvar(() => atualizarPerfil(uid, { nome, ...(tipo_conta === 'psicologo' ? {
      descricao: String(f.get('descricao') || '').trim(),
      especialidade: String(f.get('especialidade') || '').trim(),
      disponivel: f.has('disponivel'),
    } : {}) }))
  }
  return <Pagina titulo="Perfil">
    <Mensagem erro={erro} />{ok && <p role="status">{ok}</p>}
    {perfil.foto_url && <img src={perfil.foto_url} alt="Sua foto" className="size-20 rounded-full object-cover" />}
    <FotoEditavel aoSalvar={uri => void salvar(() => atualizarPerfil(uid, { foto_url: uri }))} rotulo="Trocar foto" />
    <form className={cartao + ' space-y-2'} onSubmit={editar}>
      <label>Nome<input name="nome" required maxLength={80} defaultValue={perfil.nome} className={campo} /></label>
      {tipo_conta === 'psicologo' && <>
        <label>Especialidade<input name="especialidade" defaultValue={perfil.especialidade} className={campo} /></label>
        <label>Descrição<textarea name="descricao" defaultValue={perfil.descricao} className={campo} /></label>
        <label className="block"><input type="checkbox" name="disponivel" defaultChecked={perfil.disponivel} /> Disponível para agendamentos</label>
      </>}
      <button disabled={ocupado} className={botao}>Salvar perfil</button>
    </form>
    <section className={cartao}><h2>Privacidade</h2>
      {([['ocultar_perfil','Ocultar perfil'],['ocultar_foto','Ocultar foto'],['ocultar_nome','Ocultar nome'],['restringir_mensagens','Restringir novas mensagens']] as const)
        .map(([chave, texto]) => <label key={chave} className="block"><input type="checkbox" disabled={ocupado} checked={Boolean(perfil[chave])}
          onChange={e => { const valor = e.target.checked; void salvar(() => atualizarPerfil(uid, { [chave]: valor })) }} /> {texto}</label>)}
    </section>
    {(['email','senha'] as const).map(tipo => <form key={tipo} className={cartao + ' space-y-2'} onSubmit={e => {
      e.preventDefault(); const form = e.currentTarget, f = new FormData(form)
      void salvar(async () => {
        const r = await (tipo === 'email' ? alterarEmail : alterarSenha)(String(f.get('atual')), String(f.get('novo')))
        if (!r.sucesso) throw new Error(r.erro || 'Não foi possível alterar.')
        form.reset()
      })
    }}>
      <label>Senha atual<input name="atual" type="password" required className={campo} /></label>
      <label>{tipo === 'email' ? 'Novo e-mail' : 'Nova senha'}<input name="novo" type={tipo === 'email' ? 'email' : 'password'} minLength={tipo === 'senha' ? 6 : undefined} required className={campo} /></label>
      <button disabled={ocupado} className={botao}>Alterar {tipo === 'email' ? 'e-mail' : 'senha'}</button>
    </form>)}
    <button disabled={ocupado} className={botao} onClick={() => void salvar(() => signOut(auth))}>Sair</button>
  </Pagina>
}
