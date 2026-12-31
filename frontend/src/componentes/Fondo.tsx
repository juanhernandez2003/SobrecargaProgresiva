import espejo from '../fondos/espejo.jpg'
import ladrillo from '../fondos/ladrillo.jpg'
import luces from '../fondos/luces.jpg'
import mancuernas from '../fondos/mancuernas.jpg'
import pesa from '../fondos/pesa.jpg'

const FOTOS = { pesa, espejo, ladrillo, mancuernas, luces }

export type Foto = keyof typeof FOTOS

/** Foto fija detrás de la pantalla: el contenido se desliza por encima y el fondo nunca se acaba. */
export function Fondo({ foto }: { foto: Foto }) {
  return (
    <div key={foto} className={`fondo fondo-${foto}`} aria-hidden>
      <img src={FOTOS[foto]} alt="" decoding="async" />
    </div>
  )
}

/** Descarga las demás fotos con la app ya abierta: el service worker las guarda y quedan disponibles sin red (RN-37). */
export function precargarFondos(): void {
  Object.values(FOTOS).forEach((url) => {
    new Image().src = url
  })
}
