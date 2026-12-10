/**
 * Configuración de planos y posiciones de tachos.
 *
 * El plano se dibuja íntegramente en SVG a partir de esta configuración
 * (viewBox 0 0 1500 780). Cada planta muestra solo sus 3 peines y el hall
 * central que los conecta en la base. En cada peine el pasillo queda a la
 * izquierda y la columna de aulas a la derecha.
 *
 * Para mover un tacho, editá `tachosDeAula` (posición relativa dentro del aula)
 * o las constantes de layout de abajo.
 */

export type PisoId = 'PB' | 'PA'

export const VIEWBOX = { width: 1600, height: 780 } as const

export const PLANOS: Record<PisoId, { nombre: string }> = {
  PB: { nombre: 'Planta Baja' },
  PA: { nombre: 'Planta Alta' },
}

/** Metros reales por unidad del viewBox (1500 u ≈ 150 m de frente). */
export const METROS_POR_UNIDAD = 0.1

/** Costo de subir/bajar un piso por escalera, en unidades del viewBox (≈ 12 m). */
export const COSTO_ESCALERA = 120

const MARGEN = 30
const SEPARACION = 40
/** Franja a la derecha del Peine 3 reservada para el Patio y el Gimnasio (solo PB). */
const ZONA_DERECHA = 420
const ANCHO_PEINE = (VIEWBOX.width - 2 * MARGEN - 2 * SEPARACION - ZONA_DERECHA) / 3
const ANCHO_PASILLO = 100
const AULAS_Y = 90
const ALTO_AULA = 110
const CANT_AULAS = 5
const FIN_PEINES = MARGEN + 3 * ANCHO_PEINE + 2 * SEPARACION

/** Hall central de Planta Baja: conecta los 3 peines, el Patio y el Gimnasio. */
export const HALL = {
  x: MARGEN,
  y: AULAS_Y + CANT_AULAS * ALTO_AULA + 20,
  w: VIEWBOX.width - 2 * MARGEN,
  h: 110,
}

/** Hall de Planta Alta: termina en el Peine 6 (no hay Patio ni Gimnasio arriba). */
export const HALL_PA = { ...HALL, w: FIN_PEINES - MARGEN }

export const hallDe = (piso: PisoId) => (piso === 'PB' ? HALL : HALL_PA)

/** Patio a cielo abierto entre el Peine 3 y el Gimnasio, solo en Planta Baja. */
export const PATIO = {
  nombre: 'Patio',
  piso: 'PB' as PisoId,
  rect: { x: FIN_PEINES + 30, y: AULAS_Y, w: 240, h: HALL.y - AULAS_Y },
  /** Acceso desde el Hall Central, en el borde inferior del patio. */
  entrada: { x: FIN_PEINES + 30 + 120, ancho: 150 },
}

export const GIMNASIO = {
  nombre: 'Gimnasio',
  rect: {
    x: PATIO.rect.x + PATIO.rect.w + 20,
    y: AULAS_Y,
    w: VIEWBOX.width - MARGEN - (PATIO.rect.x + PATIO.rect.w + 20),
    h: HALL.y - AULAS_Y,
  },
}

/** Línea central de circulación del hall. */
export const PASILLO_Y = HALL.y + 45

/** Separación entre el carril de ida y el de vuelta, para que la ruta no se superponga. */
export const CARRIL = 14

const x0Peine = (i: number) => MARGEN + i * (ANCHO_PEINE + SEPARACION)
const galeria = (i: number) => Math.round(x0Peine(i) + ANCHO_PASILLO / 2)

/** Escaleras en la base de cada pasillo, conectan PB con PA. */
export const ESCALERAS = [
  { id: 'E1', nombre: 'Escalera Peine 1', x: galeria(0), y: HALL.y + 88 },
  { id: 'E2', nombre: 'Escalera Peine 2', x: galeria(1), y: HALL.y + 88 },
  { id: 'E3', nombre: 'Escalera Peine 3', x: galeria(2), y: HALL.y + 88 },
] as const

/** Punto de inicio y fin del recorrido (extremo derecho del hall de Planta Baja). */
export const DEPOSITO = {
  nombre: 'Depósito Maestranza',
  piso: 'PB' as PisoId,
  x: HALL.x + HALL.w - 40,
  y: PASILLO_Y,
}

export type Rect = { x: number; y: number; w: number; h: number }

export type AulaConfig = {
  id: string
  numero: number
  /** Nombre del ambiente tal como figura en el plano. */
  ambiente: string
  rect: Rect
}

export type PeineConfig = {
  id: number
  nombre: string
  piso: PisoId
  /** X central del pasillo vertical del peine (lado izquierdo). */
  galeriaX: number
  pasillo: Rect
  aulas: AulaConfig[]
}

export type TachoConfig = {
  id: string
  letra: string
  tipo: string
  /** Peine al que pertenece; 0 para los tachos del Patio. */
  peineId: number
  aulaId: string
  piso: PisoId
  x: number
  y: number
  /** true si el tacho tiene un sensor ESP32 físico reportando a la API. */
  sensor: boolean
}

const crearPeine = (
  id: number,
  piso: PisoId,
  indice: number,
  quinta?: string,
): PeineConfig => {
  const x0 = x0Peine(indice)
  const xAulas = x0 + ANCHO_PASILLO
  const anchoAulas = ANCHO_PEINE - ANCHO_PASILLO
  return {
    id,
    nombre: `Peine ${id}`,
    piso,
    galeriaX: galeria(indice),
    pasillo: { x: x0, y: AULAS_Y, w: ANCHO_PASILLO, h: HALL.y - AULAS_Y },
    aulas: Array.from({ length: CANT_AULAS }, (_, i) => ({
      id: `P${id}-A${i + 1}`,
      numero: i + 1,
      ambiente:
        i === CANT_AULAS - 1 && quinta ? quinta : `Aula ${piso} ${indice + 1}0${i + 1}`,
      rect: { x: xAulas, y: AULAS_Y + i * ALTO_AULA, w: anchoAulas, h: ALTO_AULA },
    })),
  }
}

export const PEINES: PeineConfig[] = [
  crearPeine(1, 'PB', 0),
  crearPeine(2, 'PB', 1, 'Laboratorio PB'),
  crearPeine(3, 'PB', 2),
  crearPeine(4, 'PA', 0),
  crearPeine(5, 'PA', 1, 'Sala Informática'),
  crearPeine(6, 'PA', 2),
]

/** Tachos con sensor ESP32 instalado; el resto se completa con datos simulados. */
const TACHOS_CON_SENSOR = new Set(['P2-A1-A', 'P2-A1-B', 'P3-A2-A', 'P5-A3-A'])

const tachosDeAula = (peine: PeineConfig, aula: AulaConfig): TachoConfig[] => {
  const { x, y, w, h } = aula.rect
  const fila = Math.round(y + h * 0.5)
  return [
    { letra: 'A' as const, tipo: 'Residuos generales', x: x + w * 0.35 },
    { letra: 'B' as const, tipo: 'Reciclables', x: x + w * 0.7 },
  ].map((t) => {
    const id = `${aula.id}-${t.letra}`
    return {
      id,
      letra: t.letra,
      tipo: t.tipo,
      peineId: peine.id,
      aulaId: aula.id,
      piso: peine.piso,
      x: Math.round(t.x),
      y: fila,
      sensor: TACHOS_CON_SENSOR.has(id),
    }
  })
}

export const PATIO_ID = 0
export const PATIO_AULA_ID = 'PATIO'

/** 2 tachos en la entrada del Patio, a ambos lados del acceso desde el hall. */
export const TACHOS_PATIO: TachoConfig[] = [1, 2].map((n) => ({
  id: `PATIO-${n}`,
  letra: String(n),
  tipo: n === 1 ? 'Residuos generales' : 'Reciclables',
  peineId: PATIO_ID,
  aulaId: PATIO_AULA_ID,
  piso: PATIO.piso,
  x: Math.round(PATIO.entrada.x + (n === 1 ? -40 : 40)),
  y: HALL.y - 30,
  sensor: false,
}))

export const TACHOS: TachoConfig[] = [
  ...PEINES.flatMap((p) => p.aulas.flatMap((a) => tachosDeAula(p, a))),
  ...TACHOS_PATIO,
]

export const TACHO_POR_ID = new Map(TACHOS.map((t) => [t.id, t]))
export const PEINE_POR_ID = new Map(PEINES.map((p) => [p.id, p]))
export const AULA_POR_ID = new Map(
  PEINES.flatMap((p) => p.aulas.map((a) => [a.id, a] as const)),
)

export const UMBRAL_CRITICO = 75
export const UMBRAL_MEDIO = 40

export type NivelEstado = 'vacio' | 'medio' | 'lleno'

export const estadoNivel = (nivel: number): NivelEstado =>
  nivel >= UMBRAL_CRITICO ? 'lleno' : nivel >= UMBRAL_MEDIO ? 'medio' : 'vacio'
