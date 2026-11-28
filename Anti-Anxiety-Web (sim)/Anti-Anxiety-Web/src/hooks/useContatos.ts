import { useEffect, useState } from 'react'
import { adicionarContato, atualizarContato, listarContatos, removerContato } from '../services/emergencyContacts'
import type { ContatoEmergencia } from '../types'

export function useContatos(uid: string) {
  const [contatos, setContatos] = useState<ContatoEmergencia[]>([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)
  useEffect(() => {
    let ativo = true
    listarContatos(uid)
      .then(lista => { if (ativo) setContatos(lista) })
      .catch(() => { if (ativo) setErro('Não foi possível carregar os contatos.') })
      .finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [uid])

  async function salvar(id: string | null, campos: Pick<ContatoEmergencia, 'nome' | 'telefone' | 'tipo_relacao'>) {
    if (id) {
      await atualizarContato(uid, id, campos)
      setContatos(lista => lista.map(contato => contato.id_contato === id ? { ...contato, ...campos } : contato))
    } else {
      const novo = await adicionarContato({ id_usuario: uid, ...campos })
      setContatos(lista => [...lista, novo])
    }
  }

  async function excluir(id: string) {
    await removerContato(uid, id)
    setContatos(lista => lista.filter(contato => contato.id_contato !== id))
  }
  return { contatos, erro, carregando, salvar, excluir }
}

