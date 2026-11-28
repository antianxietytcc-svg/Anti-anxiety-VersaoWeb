import { useContext } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import { auth } from '../lib/firebase'

export function RotaProtegida() {
  const { usuario, perfil, carregando, erro } = useContext(AutenticacaoContexto)
  if (carregando) return <p role="status">Carregando…</p>
  if (!usuario) return <Navigate to="/" replace />
  if (!perfil) return <main className="p-4"><p role="alert">{erro}</p><button onClick={() => void signOut(auth)}>Voltar ao login</button></main>
  return <Outlet key={perfil.uid} />
}
