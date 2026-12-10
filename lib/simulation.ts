import { PATIO_ID, TACHOS } from './mapConfig'

export type Niveles = Record<string, number>

const pseudoAleatorio = (semilla: number) => {
  let s = semilla
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const rango = (rand: () => number, min: number, max: number) =>
  Math.round(min + rand() * (max - min))

const porPeine = (
  rangos: Record<number, [number, number]>,
  semilla = 7,
): Niveles => {
  const rand = pseudoAleatorio(semilla)
  return Object.fromEntries(
    TACHOS.map((t) => {
      // El Patio linda con el Peine 3: si el escenario no lo define, toma su mismo rango.
      const [min, max] = rangos[t.peineId] ?? rangos[t.peineId === PATIO_ID ? 3 : t.peineId]
      return [t.id, rango(rand, min, max)]
    }),
  )
}

export type Escenario = { id: string; nombre: string; descripcion: string; generar: () => Niveles }

export const ESCENARIOS: Escenario[] = [
  {
    id: 'p1-vacio',
    nombre: 'Peine 1 vacío, Peines 2 y 3 llenos',
    descripcion: 'Planta Baja con carga desigual, Planta Alta tranquila.',
    generar: () =>
      porPeine({ 1: [2, 30], 2: [78, 98], 3: [76, 96], 4: [5, 45], 5: [10, 60], 6: [5, 35] }, 11),
  },
  {
    id: 'todo-vacio',
    nombre: 'Todo vacío',
    descripcion: 'Escuela recién limpia, no hace falta recorrer.',
    generar: () => porPeine({ 1: [0, 15], 2: [0, 15], 3: [0, 15], 4: [0, 15], 5: [0, 15], 6: [0, 15] }),
  },
  {
    id: 'solo-alta',
    nombre: 'Solo Planta Alta llena',
    descripcion: 'Fuerza el uso de escaleras.',
    generar: () =>
      porPeine({ 1: [0, 35], 2: [0, 35], 3: [0, 35], 4: [70, 99], 5: [55, 99], 6: [70, 99] }, 23),
  },
  {
    id: 'fin-jornada',
    nombre: 'Fin de jornada',
    descripcion: 'Casi todos los tachos superan el umbral.',
    generar: () =>
      porPeine({ 1: [72, 100], 2: [72, 100], 3: [72, 100], 4: [72, 100], 5: [72, 100], 6: [72, 100] }, 5),
  },
]

type PerfilPeine = 'vacio' | 'mixto' | 'critico'

const RANGOS_PERFIL: Record<PerfilPeine, [number, number]> = {
  vacio: [0, 30],
  mixto: [10, 72],
  critico: [35, 100],
}

/**
 * Escenario aleatorio realista: cada peine (y el Patio) recibe un perfil (vacío, mixto o crítico),
 * garantizando al menos un peine vacío y al menos un tacho crítico (≥75%).
 */
export const escenarioAleatorio = (): Niveles => {
  const peines = [...new Set(TACHOS.map((t) => t.peineId))]
  const mezclados = [...peines].sort(() => Math.random() - 0.5)
  const perfiles = new Map<number, PerfilPeine>()
  mezclados.forEach((id, i) => {
    const perfil: PerfilPeine =
      i === 0 ? 'vacio' : i === 1 ? 'critico' : (['vacio', 'mixto', 'critico'] as const)[Math.floor(Math.random() * 3)]
    perfiles.set(id, perfil)
  })

  const niveles: Niveles = Object.fromEntries(
    TACHOS.map((t) => {
      const [min, max] = RANGOS_PERFIL[perfiles.get(t.peineId)!]
      return [t.id, rango(Math.random, min, max)]
    }),
  )

  for (const [id, perfil] of perfiles) {
    if (perfil !== 'critico') continue
    const delPeine = TACHOS.filter((t) => t.peineId === id)
    const elegido = delPeine[Math.floor(Math.random() * delPeine.length)]
    niveles[elegido.id] = rango(Math.random, 78, 100)
  }
  return niveles
}

export const NIVELES_INICIALES: Niveles = porPeine(
  { 0: [50, 85], 1: [5, 45], 2: [30, 95], 3: [20, 90], 4: [0, 40], 5: [40, 95], 6: [10, 70] },
  42,
)
