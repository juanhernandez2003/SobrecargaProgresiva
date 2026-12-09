// RN-59 a RN-62: fotos de progreso. Se comprimen en el teléfono y se suben directo (no caben en la cola).
import { api, obtenerClave } from '../api/cliente'
import type { AlmacenamientoDto, EtiquetaFoto, FotoDto } from '../api/tipos'
import { uuid } from '../dominio/formato'
import { crearTienda } from './tienda'

const tiendaFotos = crearTienda<FotoDto[]>('fotos', [])
const tiendaAlmacenamiento = crearTienda<AlmacenamientoDto | null>('almacenamiento', null)

export const useFotos = tiendaFotos.usar
export const fotosActuales = tiendaFotos.obtener
export const useAlmacenamiento = tiendaAlmacenamiento.usar

/** RN-61: desde este porcentaje la app avisa y ofrece liberar espacio. */
export const UMBRAL_AVISO = 95

export const NOMBRE_ETIQUETA: Record<EtiquetaFoto, string> = {
  FRENTE: 'Frente', PERFIL: 'Perfil', ESPALDA: 'Espalda', OTRA: 'Otra',
}

const ordenar = (l: FotoDto[]) =>
  [...l].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadaEn.localeCompare(a.creadaEn))

export async function cargarFotos(): Promise<void> {
  tiendaFotos.poner(ordenar(await api.get<FotoDto[]>('/api/fotos')))
}

export async function cargarAlmacenamiento(): Promise<AlmacenamientoDto> {
  const a = await api.get<AlmacenamientoDto>('/api/almacenamiento')
  tiendaAlmacenamiento.poner(a)
  return a
}

// ---------- Compresión (RN-59) ----------

/** Lado mayor de la foto y de la miniatura, y calidad JPEG: una foto queda en ~200–400 KB. */
const LADO_FOTO = 1600
const LADO_MINI = 360

async function cargarImagen(archivo: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode() // el navegador ya aplica la orientación de la cámara (EXIF)
    return img
  } finally {
    // la imagen decodificada sigue usable tras revocar la URL
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}

function aJpeg(img: HTMLImageElement, lado: number, calidad: number): Promise<{ blob: Blob; ancho: number; alto: number }> {
  const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
  const ancho = Math.max(1, Math.round(img.naturalWidth * escala))
  const alto = Math.max(1, Math.round(img.naturalHeight * escala))
  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const ctx = lienzo.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la foto')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, ancho, alto)
  return new Promise((ok, mal) =>
    lienzo.toBlob((b) => (b ? ok({ blob: b, ancho, alto }) : mal(new Error('No se pudo comprimir la foto'))), 'image/jpeg', calidad),
  )
}

async function aBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binario = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binario)
}

export interface FotoComprimida {
  imagen: Blob
  miniatura: Blob
  ancho: number
  alto: number
}

export async function comprimirFoto(archivo: Blob): Promise<FotoComprimida> {
  const img = await cargarImagen(archivo)
  const foto = await aJpeg(img, LADO_FOTO, 0.82)
  const mini = await aJpeg(img, LADO_MINI, 0.7)
  return { imagen: foto.blob, miniatura: mini.blob, ancho: foto.ancho, alto: foto.alto }
}

// ---------- Subir, cambiar y borrar ----------

export async function subirFoto(c: FotoComprimida, fecha: string, etiqueta: EtiquetaFoto | null): Promise<FotoDto> {
  const id = uuid()
  const cuerpo = {
    fecha, etiqueta, ancho: c.ancho, alto: c.alto,
    imagen: await aBase64(c.imagen), miniatura: await aBase64(c.miniatura),
  }
  const foto = await api.put<FotoDto>(`/api/fotos/${id}`, cuerpo, 60000)
  // la que se acaba de subir queda en caché sin volver a descargarla
  urls.set(`${id}/imagen`, Promise.resolve(URL.createObjectURL(c.imagen)))
  urls.set(`${id}/miniatura`, Promise.resolve(URL.createObjectURL(c.miniatura)))
  tiendaFotos.poner(ordenar([...tiendaFotos.obtener(), foto]))
  return foto
}

export async function cambiarFoto(f: FotoDto, fecha: string, etiqueta: EtiquetaFoto | null): Promise<void> {
  const nueva = await api.put<FotoDto>(`/api/fotos/${f.id}`, { fecha, etiqueta })
  tiendaFotos.poner(ordenar(tiendaFotos.obtener().map((x) => (x.id === f.id ? nueva : x))))
}

export async function borrarFotos(ids: string[]): Promise<number> {
  const r = await api.post<{ borradas: number }>('/api/fotos/borrar', { ids })
  const quitar = new Set(ids)
  tiendaFotos.poner(tiendaFotos.obtener().filter((f) => !quitar.has(f.id)))
  void cargarAlmacenamiento().catch(() => undefined)
  return r.borradas
}

// ---------- Ver (RN-60) ----------

const urls = new Map<string, Promise<string>>()

async function descargar(id: string, tipo: 'imagen' | 'miniatura'): Promise<Blob> {
  // la API key va en el header, por eso se descarga con fetch y no con <img src>
  const r = await fetch(`/api/fotos/${id}/${tipo}`, { headers: { 'X-API-Key': obtenerClave() } })
  if (!r.ok) throw new Error(r.status === 404 ? 'La foto ya no existe' : 'No se pudo cargar la foto')
  return r.blob()
}

/** URL local (blob:) de la foto o su miniatura; se descarga una sola vez por apertura de la app. */
export function urlFoto(id: string, tipo: 'imagen' | 'miniatura'): Promise<string> {
  const clave = `${id}/${tipo}`
  let p = urls.get(clave)
  if (!p) {
    p = descargar(id, tipo).then((b) => URL.createObjectURL(b))
    p.catch(() => urls.delete(clave))
    urls.set(clave, p)
  }
  return p
}

export function nombreArchivo(f: FotoDto): string {
  return `progreso-${f.fecha}${f.etiqueta ? '-' + NOMBRE_ETIQUETA[f.etiqueta].toLowerCase() : ''}-${f.id.slice(0, 4)}.jpg`
}

/**
 * RN-62: guardar fotos fuera de la app antes de borrarlas: con el menú de compartir del teléfono (Guardar en
 * Fotos, Archivos, WhatsApp…) o, si no hay, descargándolas una a una.
 */
export async function guardarEnTelefono(fotos: FotoDto[]): Promise<'compartido' | 'descargado' | 'cancelado'> {
  const archivos = await Promise.all(
    fotos.map(async (f) => new File([await descargar(f.id, 'imagen')], nombreArchivo(f), { type: 'image/jpeg' })),
  )
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.share && nav.canShare?.({ files: archivos })) {
    try {
      await nav.share({ files: archivos, title: 'Fotos de progreso' })
      return 'compartido'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado'
      throw e
    }
  }
  for (const a of archivos) {
    const url = URL.createObjectURL(a)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = a.name
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  return 'descargado'
}
