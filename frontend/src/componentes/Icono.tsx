// Íconos de trazo, 24x24, heredan el color del texto.
const trazos: Record<string, string> = {
  atras: 'M15 5l-7 7 7 7',
  ajustes:
    'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  // Lista con viñetas: la rutina son días con sus ejercicios
  rutina: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  izq: 'M15 6l-6 6 6 6',
  der: 'M9 6l6 6-6 6',
  arriba: 'M6 15l6-6 6 6',
  abajo: 'M6 9l6 6 6-6',
  mas: 'M12 5v14M5 12h14',
  basura: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  lapiz: 'M4 20h4L19 9l-4-4L4 16v4z',
  reloj: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  nube: 'M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9H7z',
  // RN-56: brazo mostrando el bíceps (abre el Perfil)
  biceps: 'M2 15c1.5-3 4-4.5 6.5-4.5 2.2 0 4 1 5 2.8l1-4.8h-2a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2h4a2.5 2.5 0 0 1 2.4 1.8C20.3 8.5 22 13 22 16.5c0 2-1.2 3.2-3 3.4-2 1.6-4.6 2.3-7.2 2.3-3.2 0-5.6-1-7.3-2.7-.8.1-1.6.3-2.5.5M13.5 13.3c.6 1 .8 2 .6 3.2',
  camara: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  compartir: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  comparar: 'M12 3v18M4 6h5v12H4zM15 6h5v12h-5z',
  cerrar: 'M6 6l12 12M18 6L6 18',
  // RN-68: dos flechas que se cruzan (cambiar un ejercicio por otro)
  cambiar: 'M4 7h13l-3-3M20 17H7l3 3',
  // RN-66: flecha hacia arriba sobre una barra (subir peso)
  subir: 'M12 19V7M7 11l5-5 5 5M5 21h14',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
}

export function Icono({ nombre, tam = 22 }: { nombre: keyof typeof trazos | string; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={trazos[nombre] ?? ''} />
    </svg>
  )
}
