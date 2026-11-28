import { useContext, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { AutenticacaoContexto } from '../contextos/AutenticacaoContexto'
export const campo = 'w-full rounded-lg border border-sky-200 bg-white p-2'
export const botao = 'rounded-lg bg-sky-700 px-3 py-2 text-white disabled:opacity-50'
export const cartao = 'rounded-xl border border-sky-100 bg-white p-4 shadow-sm'
export function Mensagem({ erro, carregando }: { erro?: string; carregando?: boolean }) {
  return erro ? <p role="alert" className="text-red-700">{erro}</p> : carregando ? <p role="status">Carregando…</p> : null
}
const paciente = [['/home','Início'],['/chat','Chat'],['/explore','Feed'],['/profile','Perfil']]
const psicologo = [['/pacientes','Pacientes'],['/explore','Feed'],['/agenda','Agenda'],['/notas','Notas'],['/profile','Perfil']]
export default function Pagina({ titulo, children, voltar }: { titulo: string; children: ReactNode; voltar?: string }) {
  const { perfil } = useContext(AutenticacaoContexto)
  return <main className="min-h-screen bg-sky-50 text-sky-950">
    <section className="mx-auto max-w-2xl space-y-4 px-4 pb-28 pt-5">
      {voltar && <Link className="underline" to={voltar} replace>← Voltar</Link>}
      <h1 className="text-2xl font-semibold">{titulo}</h1>{children}
    </section>
    <nav aria-label="Navegação principal" className="fixed bottom-0 inset-x-0 z-30 flex flex-wrap justify-center gap-1 bg-white p-2 border-t">
      {(perfil?.tipo_conta === 'psicologo' ? psicologo : paciente).map(([path, nome]) => <NavLink end key={path} to={path}
        className={({ isActive }) => 'rounded-lg px-2 py-2 text-sm ' + (isActive ? 'bg-sky-200' : 'hover:bg-sky-50')}>{nome}</NavLink>)}
    </nav>
  </main>
}
