import {Rotas} from "./rotas/Rotas"
import { AutenticacaoProvider } from './contextos/AutenticacaoContexto'
import { firebaseConfigurado } from './lib/firebase'

export function App(){
  if (!firebaseConfigurado) return <p role="alert">Configure as variáveis do Firebase para iniciar o Anti-Anxiety.</p>
  return (
          <AutenticacaoProvider><Rotas /></AutenticacaoProvider>
  )
}