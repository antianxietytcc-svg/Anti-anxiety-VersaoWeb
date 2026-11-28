import { useEffect, useState } from 'react'
import { prepararImagem, recorteQuadrado } from '../lib/media'
import { botao } from './Pagina'
const centro = { zoom: 1, x: .5, y: .5 }
export function FotoEditavel({ aoSalvar, rotulo = 'Escolher foto' }: { aoSalvar: (uri: string) => void; rotulo?: string }) {
  const [arquivo, setArquivo] = useState<File>()
  const [uri, setUri] = useState('')
  const [dim, setDim] = useState({ largura: 1, altura: 1 })
  const [ajuste, setAjuste] = useState(centro)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    if (!arquivo) { setUri(''); return }
    const url = URL.createObjectURL(arquivo)
    setUri(url)
    return () => URL.revokeObjectURL(url)
  }, [arquivo])
  const recorte = recorteQuadrado(dim.largura, dim.altura, ajuste)
  const escala = 240 / recorte.lado
  async function aplicar() {
    setOcupado(true); setErro('')
    try { aoSalvar(await prepararImagem(uri, ajuste)); setArquivo(undefined) }
    catch { setErro('Não foi possível ajustar essa foto. Tente um arquivo JPG ou PNG.') }
    finally { setOcupado(false) }
  }
  return <div className="space-y-2">
    <label className="block text-sm font-medium">{rotulo}<input type="file" accept="image/*" className="block max-w-full"
      onChange={e => { setArquivo(e.target.files?.[0]); e.currentTarget.value = ''; setAjuste(centro); setErro('') }} /></label>
    {uri && <div className="space-y-2">
      <div className="relative overflow-hidden rounded-lg bg-sky-100" style={{ width: 240, height: 240 }}>
        <img src={uri} alt="Prévia do enquadramento" onLoad={e => setDim({ largura: e.currentTarget.naturalWidth, altura: e.currentTarget.naturalHeight })}
          style={{ position: 'absolute', maxWidth: 'none', width: dim.largura * escala, height: dim.altura * escala, left: -recorte.x * escala, top: -recorte.y * escala }} />
      </div>
      {(['zoom', 'x', 'y'] as const).map(eixo => <label key={eixo} className="block">{({ zoom: 'Zoom', x: 'Posição horizontal', y: 'Posição vertical' })[eixo]}
        <input className="ml-3" type="range" min={eixo === 'zoom' ? 1 : 0} max={eixo === 'zoom' ? 3 : 1} step=".05" value={ajuste[eixo]} onChange={e => setAjuste({ ...ajuste, [eixo]: Number(e.target.value) })} />
      </label>)}
      <button type="button" className={botao} disabled={ocupado} onClick={() => void aplicar()}>Usar foto</button>{' '}
      <button type="button" disabled={ocupado} onClick={() => setArquivo(undefined)}>Cancelar</button>
    </div>}{erro && <p role="alert">{erro}</p>}
  </div>
}
