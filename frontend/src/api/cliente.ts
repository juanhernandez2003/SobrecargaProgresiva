import { guardar, leer } from '../estado/almacen'

/** Error de la API. `red` = no hubo respuesta (sin conexión, timeout o servidor dormido). */
export class ErrorApi extends Error {
  constructor(
    public status: number,
    mensaje: string,
    public red = false,
  ) {
    super(mensaje)
  }
}

export const EVENTO_NO_AUTORIZADO = 'sp:no-autorizado'

export function obtenerClave(): string {
  return leer<string>('apiKey', '')
}

export function guardarClave(clave: string): void {
  guardar('apiKey', clave.trim())
}

export async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown, timeoutMs = 15000): Promise<T> {
  const control = new AbortController()
  const temporizador = setTimeout(() => control.abort(), timeoutMs)
  let respuesta: Response
  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': obtenerClave(),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: control.signal,
      cache: 'no-store',
    })
  } catch {
    throw new ErrorApi(0, 'Sin conexión con el servidor', true)
  } finally {
    clearTimeout(temporizador)
  }

  if (respuesta.status === 401) {
    window.dispatchEvent(new Event(EVENTO_NO_AUTORIZADO))
    throw new ErrorApi(401, 'API key inválida')
  }
  if (!respuesta.ok) {
    let mensaje = `Error ${respuesta.status}`
    try {
      const datos = await respuesta.json()
      if (datos?.mensaje) mensaje = datos.mensaje
    } catch {
      /* respuesta sin JSON */
    }
    // 502/503/504 los devuelven los hostings mientras el servidor despierta: se tratan como red.
    throw new ErrorApi(respuesta.status, mensaje, respuesta.status >= 500)
  }
  if (respuesta.status === 204) return undefined as T
  const texto = await respuesta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

export const api = {
  get: <T>(ruta: string, timeoutMs?: number) => pedir<T>('GET', ruta, undefined, timeoutMs),
  post: <T>(ruta: string, cuerpo?: unknown) => pedir<T>('POST', ruta, cuerpo ?? {}),
  put: <T>(ruta: string, cuerpo: unknown, timeoutMs?: number) => pedir<T>('PUT', ruta, cuerpo, timeoutMs),
  del: <T>(ruta: string) => pedir<T>('DELETE', ruta),
}
