// localStorage con try/catch: en modo privado o con el almacenamiento lleno no debe romper la app.

const PREFIJO = 'sp.'

export function leer<T>(clave: string, porDefecto: T): T {
  try {
    const crudo = localStorage.getItem(PREFIJO + clave)
    return crudo === null ? porDefecto : (JSON.parse(crudo) as T)
  } catch {
    return porDefecto
  }
}

export function guardar(clave: string, valor: unknown): void {
  try {
    if (valor === null || valor === undefined) localStorage.removeItem(PREFIJO + clave)
    else localStorage.setItem(PREFIJO + clave, JSON.stringify(valor))
  } catch {
    /* sin espacio o sin permiso: se sigue en memoria */
  }
}
