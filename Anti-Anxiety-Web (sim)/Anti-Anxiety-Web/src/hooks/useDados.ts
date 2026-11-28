import { useEffect, useState } from 'react'
type Estado<T> = { dados: T; carregando: boolean; erro: string }
export function useDados<T>(inicial: T, abrir: (receber: (dados: T) => void, falhar: () => void) => () => void) {
  const [estado, setEstado] = useState<Estado<T>>({ dados: inicial, carregando: true, erro: '' })
  useEffect(() => {
    let ativo = true
    setEstado(atual => ({ ...atual, carregando: true, erro: '' }))
    const fechar = abrir(
      dados => { if (ativo) setEstado({ dados, carregando: false, erro: '' }) },
      () => { if (ativo) setEstado(atual => ({ ...atual, carregando: false, erro: 'Não foi possível carregar os dados. Confira a conexão e as permissões.' })) },
    )
    return () => { ativo = false; fechar() }
  }, [abrir])
  return estado
}
