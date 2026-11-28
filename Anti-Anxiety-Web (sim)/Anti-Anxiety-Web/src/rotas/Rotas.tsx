import { lazy, Suspense, useContext } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
import Login from '../paginas/Login'
import { RotaProtegida } from './RotaProtegida'

const Apoio = lazy(() => import('../paginas/Apoio'))
const Sons = lazy(() => import('../paginas/Apoio').then(m => ({ default: m.Sons })))
const Chat = lazy(() => import('../paginas/Chat'))
const Conversa = lazy(() => import('../paginas/Chat').then(m => ({ default: m.Conversa })))
const Diretorio = lazy(() => import('../paginas/Chat').then(m => ({ default: m.Diretorio })))
const Agenda = lazy(() => import('../paginas/Agenda'))
const Profissional = lazy(() => import('../paginas/Agenda').then(m => ({ default: m.Profissional })))
const Notas = lazy(() => import('../paginas/Notas'))
const Explore = lazy(() => import('../paginas/Explore'))
const Profile = lazy(() => import('../paginas/Profile'))
const Sobre = lazy(() => import('../paginas/Sobre'))
const Contatos = lazy(() => import('../paginas/Contatos'))

function AreaProfissional({ tipo }: { tipo: 'pacientes' | 'notas' }) {
  const { perfil } = useContext(AutenticacaoContexto)
  if (perfil?.tipo_conta !== 'psicologo') return <Navigate to="/home" replace />
  return tipo === 'pacientes' ? <Diretorio pacientes /> : <Notas />
}

export function Rotas() {
  return <BrowserRouter><Suspense fallback={<p role="status">Carregando tela…</p>}><Routes>
    <Route path="/" element={<Login />} />
    <Route element={<RotaProtegida />}>
      <Route path="/home" element={<Apoio />} />
      <Route path="/pacientes" element={<AreaProfissional tipo="pacientes" />} />
      <Route path="/psicologos" element={<Diretorio />} />
      <Route path="/psicologos/:uid" element={<Profissional />} />
      <Route path="/chat" element={<Chat />} />
      <Route path="/chat/:id" element={<Conversa />} />
      <Route path="/agenda" element={<Agenda />} />
      <Route path="/notas" element={<AreaProfissional tipo="notas" />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/contatos" element={<Contatos />} />
      <Route path="/sons" element={<Sons />} />
      <Route path="/sobre" element={<Sobre />} />
    </Route>
    <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes></Suspense></BrowserRouter>
}
