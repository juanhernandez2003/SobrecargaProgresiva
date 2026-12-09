import { useEffect, useState } from 'react'
import { urlFoto } from '../estado/fotos'

/** RN-60: muestra una foto (o su miniatura) descargada con la API key. */
export function FotoImg({
  id, tipo = 'miniatura', alt = '', className = '',
}: {
  id: string
  tipo?: 'imagen' | 'miniatura'
  alt?: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let vivo = true
    setUrl(null)
    setError(false)
    urlFoto(id, tipo)
      .then((u) => vivo && setUrl(u))
      .catch(() => vivo && setError(true))
    return () => {
      vivo = false
    }
  }, [id, tipo])

  return (
    <div className={`foto foto-${tipo} ${className}`}>
      {url ? <img src={url} alt={alt} draggable={false} /> : <span className="foto-estado">{error ? 'Sin conexión' : ''}</span>}
    </div>
  )
}
