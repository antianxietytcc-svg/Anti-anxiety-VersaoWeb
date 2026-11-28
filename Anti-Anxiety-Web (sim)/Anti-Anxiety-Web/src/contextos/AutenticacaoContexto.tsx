import { createContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import type { PerfilFirestore } from '../lib/firestore'

type Sessao = { usuario: User | null; perfil: PerfilFirestore | null; carregando: boolean; erro: string }
const inicial: Sessao = { usuario: null, perfil: null, carregando: true, erro: '' }
export const AutenticacaoContexto = createContext<Sessao>(inicial)

export function AutenticacaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState(inicial)
  useEffect(() => {
    let cancelarPerfil: (() => void) | undefined
    const cancelarAuth = onAuthStateChanged(auth, (usuario) => {
      cancelarPerfil?.()
      setSessao({ ...inicial, usuario, carregando: Boolean(usuario) })
      if (!usuario) return
      cancelarPerfil = onSnapshot(doc(db, 'usuarios', usuario.uid), (snap) => {
        const perfil = snap.data() as PerfilFirestore | undefined
        setSessao({ usuario, perfil: perfil ?? null, carregando: false, erro: perfil ? '' : 'O perfil desta conta não foi encontrado.' })
      }, () => setSessao({ usuario, perfil: null, carregando: false, erro: 'Não foi possível abrir seu perfil.' }))
    })
    return () => { cancelarAuth(); cancelarPerfil?.() }
  }, [])
  return <AutenticacaoContexto.Provider value={sessao}>{children}</AutenticacaoContexto.Provider>
}
