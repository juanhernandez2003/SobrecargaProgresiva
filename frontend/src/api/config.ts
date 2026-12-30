import { useEffect, useState } from 'react'

/** GET /api/config: público, se lee antes de tener la API key. */
export interface ConfigApp {
  /** Este servidor es la demo: datos de ejemplo en memoria, sin clave. */
  demo: boolean
  /** A dónde lleva "Probar la demo" en la pantalla de la clave (null = sin botón). */
  demoUrl: string | null
}

const SIN_CONFIG: ConfigApp = { demo: false, demoUrl: null }

export async function cargarConfig(): Promise<ConfigApp> {
  try {
    const r = await fetch('/api/config', { cache: 'no-store' })
    if (!r.ok) return SIN_CONFIG
    const datos = (await r.json()) as Partial<ConfigApp>
    const url = typeof datos.demoUrl === 'string' && /^https?:\/\//i.test(datos.demoUrl) ? datos.demoUrl : null
    return { demo: datos.demo === true, demoUrl: url }
  } catch {
    // sin red o un servidor viejo sin /api/config: la app sigue como siempre
    return SIN_CONFIG
  }
}

export function useConfig(): ConfigApp {
  const [config, setConfig] = useState<ConfigApp>(SIN_CONFIG)
  useEffect(() => {
    let vivo = true
    void cargarConfig().then((c) => vivo && setConfig(c))
    return () => {
      vivo = false
    }
  }, [])
  return config
}
