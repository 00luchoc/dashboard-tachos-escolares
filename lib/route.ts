import {
  AULA_POR_ID,
  CARRIL,
  COSTO_ESCALERA,
  DEPOSITO,
  ESCALERAS,
  METROS_POR_UNIDAD,
  PASILLO_Y,
  PATIO,
  PATIO_ID,
  PEINE_POR_ID,
  PLANOS,
  TACHOS,
  UMBRAL_CRITICO,
  type PeineConfig,
  type PisoId,
  type TachoConfig,
} from './mapConfig'

export type Punto = { x: number; y: number }
export type TramoRuta = { piso: PisoId; puntos: Punto[] }

export type PasoRuta =
  | { tipo: 'inicio'; piso: PisoId; texto: string }
  | { tipo: 'tacho'; piso: PisoId; orden: number; tacho: TachoConfig; nivel: number; texto: string }
  | { tipo: 'escalera'; piso: PisoId; destino: PisoId; texto: string }
  | { tipo: 'fin'; piso: PisoId; texto: string }

export type ResultadoRuta = {
  tramos: TramoRuta[]
  pasos: PasoRuta[]
  ordenPorTacho: Map<string, number>
  distanciaM: number
  distanciaCompletaM: number
  ahorroPct: number
  peinesVisitados: number[]
  patioVisitado: boolean
}

type Estado = { piso: PisoId; x: number }

/** Tramo a recorrer dentro de una zona (un peine o el Patio), entrando y saliendo por el hall. */
type Recorrido = {
  piso: PisoId
  puntos: Punto[]
  orden: TachoConfig[]
  costo: number
  entradaX: number
  salidaX: number
}

/** Desvío de la línea de regreso dentro del aula, para que ida y vuelta no se pisen. */
const VUELTA_AULA = 24

const largo = (pts: Punto[]) =>
  pts.slice(1).reduce((acc, p, i) => acc + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0)

/**
 * Recorrido dentro de un peine: sube por el carril izquierdo del pasillo hasta el
 * aula crítica más alejada, y baja por el carril derecho entrando a cada aula
 * (hacia la derecha) para visitar sus tachos, volviendo por una línea paralela.
 */
const recorridoEnPeine = (peine: PeineConfig, tachos: TachoConfig[]): Recorrido => {
  const subida = peine.galeriaX - CARRIL
  const bajada = peine.galeriaX + CARRIL
  const porAula = new Map<string, TachoConfig[]>()
  for (const t of tachos) porAula.set(t.aulaId, [...(porAula.get(t.aulaId) ?? []), t])

  const aulas = [...porAula.keys()].sort(
    (a, b) => AULA_POR_ID.get(a)!.rect.y - AULA_POR_ID.get(b)!.rect.y,
  )

  const puntos: Punto[] = []
  const orden: TachoConfig[] = []
  aulas.forEach((aulaId, i) => {
    const enAula = porAula.get(aulaId)!.sort((a, b) => a.x - b.x)
    const fila = enAula[0].y
    const ultimo = enAula[enAula.length - 1]
    puntos.push({ x: i === 0 ? subida : bajada, y: fila })
    for (const t of enAula) {
      puntos.push({ x: t.x, y: t.y })
      orden.push(t)
    }
    puntos.push({ x: ultimo.x, y: fila + VUELTA_AULA }, { x: bajada, y: fila + VUELTA_AULA })
  })

  const costo = largo([{ x: subida, y: PASILLO_Y }, ...puntos, { x: bajada, y: PASILLO_Y }])
  return { piso: peine.piso, puntos, orden, costo, entradaX: subida, salidaX: bajada }
}

/**
 * Recorrido en la entrada del Patio: sube desde el hall hasta el primer tacho,
 * avanza hacia la derecha por la entrada y vuelve a bajar al hall por un carril paralelo.
 */
const recorridoEnPatio = (tachos: TachoConfig[]): Recorrido => {
  const orden = [...tachos].sort((a, b) => a.x - b.x)
  const fila = orden[0].y
  const salidaX = orden[orden.length - 1].x + 2 * CARRIL
  const puntos: Punto[] = [...orden.map((t) => ({ x: t.x, y: t.y })), { x: salidaX, y: fila }]
  const costo = largo([{ x: orden[0].x, y: PASILLO_Y }, ...puntos, { x: salidaX, y: PASILLO_Y }])
  return { piso: PATIO.piso, puntos, orden, costo, entradaX: orden[0].x, salidaX }
}

const recorridoDeZona = (zonaId: number, tachos: TachoConfig[]) =>
  zonaId === PATIO_ID ? recorridoEnPatio(tachos) : recorridoEnPeine(PEINE_POR_ID.get(zonaId)!, tachos)

const mejorEscalera = (desde: number, hasta: number) =>
  ESCALERAS.reduce((best, e) =>
    Math.abs(desde - e.x) + Math.abs(e.x - hasta) <
    Math.abs(desde - best.x) + Math.abs(best.x - hasta)
      ? e
      : best,
  )

const costoTransicion = (a: Estado, b: Estado) => {
  if (a.piso === b.piso) return Math.abs(a.x - b.x)
  const e = mejorEscalera(a.x, b.x)
  return Math.abs(a.x - e.x) + Math.abs(e.x - b.x) + 2 * (e.y - PASILLO_Y) + COSTO_ESCALERA
}

function* permutaciones<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items
    return
  }
  for (let i = 0; i < items.length; i++) {
    const resto = [...items.slice(0, i), ...items.slice(i + 1)]
    for (const p of permutaciones(resto)) yield [items[i], ...p]
  }
}

const INICIO: Estado = { piso: DEPOSITO.piso, x: DEPOSITO.x }

const mejorOrden = (recorridos: Map<number, Recorrido>) => {
  const zonas = [...recorridos.keys()]
  let mejor = { orden: zonas, costo: Number.POSITIVE_INFINITY }
  for (const orden of permutaciones(zonas)) {
    let costo = 0
    let actual = INICIO
    for (const id of orden) {
      const r = recorridos.get(id)!
      costo += costoTransicion(actual, { piso: r.piso, x: r.entradaX }) + r.costo
      actual = { piso: r.piso, x: r.salidaX }
    }
    costo += costoTransicion(actual, INICIO)
    if (costo < mejor.costo) mejor = { orden, costo }
  }
  return mejor
}

const recorridosPorZona = (tachos: TachoConfig[]) => {
  const grupos = new Map<number, TachoConfig[]>()
  for (const t of tachos) grupos.set(t.peineId, [...(grupos.get(t.peineId) ?? []), t])
  return new Map([...grupos].map(([id, ts]) => [id, recorridoDeZona(id, ts)]))
}

const DISTANCIA_COMPLETA = mejorOrden(recorridosPorZona(TACHOS)).costo * METROS_POR_UNIDAD

const textoTacho = (t: TachoConfig) => {
  if (t.peineId === PATIO_ID) return `${PLANOS[t.piso].nombre} · Entrada Patio · Tacho ${t.letra}`
  const peine = PEINE_POR_ID.get(t.peineId)!
  const aula = AULA_POR_ID.get(t.aulaId)!
  return `${PLANOS[t.piso].nombre} · ${peine.nombre} · Aula ${aula.numero} — Tacho ${t.letra}`
}

export function calcularRuta(niveles: Record<string, number>): ResultadoRuta {
  const criticos = TACHOS.filter((t) => (niveles[t.id] ?? 0) >= UMBRAL_CRITICO)
  const recorridos = recorridosPorZona(criticos)
  const { orden } = mejorOrden(recorridos)

  if (orden.length === 0) {
    return {
      tramos: [],
      pasos: [],
      ordenPorTacho: new Map(),
      distanciaM: 0,
      distanciaCompletaM: DISTANCIA_COMPLETA,
      ahorroPct: 100,
      peinesVisitados: [],
      patioVisitado: false,
    }
  }

  const tramos: TramoRuta[] = []
  const pasos: PasoRuta[] = [
    { tipo: 'inicio', piso: 'PB', texto: `Salida desde ${DEPOSITO.nombre} (Planta Baja)` },
  ]
  const ordenPorTacho = new Map<string, number>()

  let tramo: TramoRuta = { piso: DEPOSITO.piso, puntos: [{ x: DEPOSITO.x, y: DEPOSITO.y }] }
  let piso: PisoId = DEPOSITO.piso

  /** Avanza por el hall usando el carril superior hacia el oeste y el inferior hacia el este. */
  const porHall = (x: number) => {
    const actual = tramo.puntos[tramo.puntos.length - 1]
    if (actual.x === x) return
    const carril = x < actual.x ? PASILLO_Y - CARRIL : PASILLO_Y + CARRIL
    tramo.puntos.push({ x: actual.x, y: carril }, { x, y: carril })
  }

  const irA = (destino: PisoId, x: number) => {
    if (destino !== piso) {
      const actual = tramo.puntos[tramo.puntos.length - 1]
      const e = mejorEscalera(actual.x, x)
      porHall(e.x)
      tramo.puntos.push({ x: e.x, y: e.y })
      tramos.push(tramo)
      pasos.push({
        tipo: 'escalera',
        piso,
        destino,
        texto: `${destino === 'PA' ? 'Subir' : 'Bajar'} por ${e.nombre} a ${PLANOS[destino].nombre}`,
      })
      tramo = { piso: destino, puntos: [{ x: e.x, y: e.y }] }
      piso = destino
    }
    porHall(x)
  }

  let n = 1
  for (const id of orden) {
    const r = recorridos.get(id)!
    irA(r.piso, r.entradaX)
    tramo.puntos.push(...r.puntos)
    for (const t of r.orden) {
      ordenPorTacho.set(t.id, n)
      pasos.push({
        tipo: 'tacho',
        piso: t.piso,
        orden: n,
        tacho: t,
        nivel: niveles[t.id] ?? 0,
        texto: textoTacho(t),
      })
      n++
    }
  }
  irA(DEPOSITO.piso, DEPOSITO.x)
  tramo.puntos.push({ x: DEPOSITO.x, y: DEPOSITO.y })
  tramos.push(tramo)
  pasos.push({ tipo: 'fin', piso: 'PB', texto: `Regreso a ${DEPOSITO.nombre}` })

  for (const t of tramos) {
    t.puntos = t.puntos.filter(
      (p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y,
    )
  }

  const distanciaM =
    (tramos.reduce((acc, t) => acc + largo(t.puntos), 0) +
      (tramos.length - 1) * COSTO_ESCALERA) *
    METROS_POR_UNIDAD

  return {
    tramos,
    pasos,
    ordenPorTacho,
    distanciaM,
    distanciaCompletaM: DISTANCIA_COMPLETA,
    ahorroPct:
      DISTANCIA_COMPLETA === 0 ? 0 : Math.max(0, 1 - distanciaM / DISTANCIA_COMPLETA) * 100,
    peinesVisitados: orden.filter((id) => id !== PATIO_ID),
    patioVisitado: orden.includes(PATIO_ID),
  }
}
