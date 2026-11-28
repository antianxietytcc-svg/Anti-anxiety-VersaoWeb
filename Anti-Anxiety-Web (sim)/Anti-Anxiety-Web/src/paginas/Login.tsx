import { cadastrarUsuario } from '../lib/firestore'
import { useContext, useState, type FormEvent } from 'react'
import { Button, TextField } from '@mui/material'
import { Navigate } from 'react-router-dom'
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import { auth } from '../lib/firebase'

export default function Login() {
  const { usuario, carregando } = useContext(AutenticacaoContexto)
  const [cadastro, setCadastro] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setOcupado(true)
    setMensagem('')
    try {
      if (cadastro) {
        const r = await cadastrarUsuario(nome, email, senha, 'paciente')
        if (!r.sucesso) setMensagem(r.erro || 'Não foi possível cadastrar.')
      } else await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), senha)
    } catch (erro) {
      const codigo = erro instanceof Error && "code" in erro ? String(erro.code) : ""
      setMensagem(codigo ? `Não foi possível entrar (${codigo}).` : "Não foi possível entrar. Confira sua conexão.")
    } finally {
      setOcupado(false)
    }
  }
  async function recuperar() {
    if (!email.trim()) { setMensagem('Informe seu e-mail para redefinir a senha.'); return }
    setOcupado(true)
    setMensagem('')
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase())
      setMensagem('Se houver uma conta cadastrada, confira a caixa de entrada.')
    } catch {
      setMensagem('Não foi possível iniciar a recuperação de senha.')
    } finally {
      setOcupado(false)
    }
  }

  if (carregando) return <p role="status">Verificando sessão...</p>
  if (usuario) return <Navigate to="/home" replace />
  return (
    <main className="grid min-h-screen place-items-center bg-sky-100 p-4">
      <form onSubmit={entrar} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl">
        <h1 className="text-2xl text-sky-800">Anti-Anxiety</h1>
        {cadastro && <TextField fullWidth required label="Nome" value={nome} onChange={e => setNome(e.target.value)} />}
        <TextField fullWidth required label="E-mail" type="email" value={email} onChange={e => setEmail(e.target.value)} />
        <TextField fullWidth required label="Senha" type="password" value={senha} onChange={e => setSenha(e.target.value)} />
        <Button fullWidth type="submit" variant="contained" disabled={ocupado}>{cadastro ? "Criar conta" : "Entrar"}</Button>
        <Button type="button" disabled={ocupado} onClick={() => { setCadastro(v => !v); setMensagem("") }}>{cadastro ? "Já tenho conta" : "Criar conta de paciente"}</Button>
        <Button type="button" onClick={recuperar} disabled={ocupado}>Esqueci a senha</Button>
        {mensagem && <p role="status">{mensagem}</p>}
      </form>
    </main>
  )
}

