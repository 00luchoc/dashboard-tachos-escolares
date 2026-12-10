'use client'

import { useCallback, useMemo, useState } from 'react'
import useSWR from 'swr'
import { TACHO_POR_ID } from '@/lib/mapConfig'
import { NIVELES_INICIALES, type Niveles } from '@/lib/simulation'

export const API_HOST = '10.56.2.34:3000'
export const API_URL = `http://${API_HOST}/api/estado`
const POLLING_MS = 2000

export type OrigenDato = 'esp32' | 'simulado'
export type EstadoConexion = 'conectando' | 'online' | 'simulacion'

/**
 * Formatos aceptados desde la API:
 *  { "tachos": [{ "id": "P2-A1-A", "nivel": 92 }, ...] }
 *  [{ "id": "P2-A1-A", "nivel": 92 }, ...]
 *  { "P2-A1-A": 92, ... }
 */
type TachoApi = { id: string; nivel?: number; porcentaje?: number; llenado?: number }
type RespuestaApi = { tachos: TachoApi[] } | TachoApi[] | Record<string, number>

const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)))

const normalizar = (json: RespuestaApi): Niveles => {
  const lista: TachoApi[] = Array.isArray(json)
    ? json
    : 'tachos' in json && Array.isArray(json.tachos)
      ? json.tachos
      : Object.entries(json as Record<string, number>).map(([id, nivel]) => ({ id, nivel }))

  const niveles: Niveles = {}
  for (const t of lista) {
    const valor = t.nivel ?? t.porcentaje ?? t.llenado
    if (TACHO_POR_ID.has(t.id) && typeof valor === 'number') niveles[t.id] = clamp(valor)
  }
  return niveles
}

const fetcher = async (url: string): Promise<Niveles> => {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(1800) })
  if (!res.ok) throw new Error(`API respondió ${res.status}`)
  return normalizar((await res.json()) as RespuestaApi)
}

export function useEstadoTachos() {
  const [simulados, setSimulados] = useState<Niveles>(NIVELES_INICIALES)
  const [forzarSimulacion, setForzarSimulacion] = useState(false)

  const { data, error, isLoading } = useSWR(forzarSimulacion ? null : API_URL, fetcher, {
    refreshInterval: POLLING_MS,
    errorRetryInterval: POLLING_MS,
    shouldRetryOnError: true,
    revalidateOnFocus: false,
    dedupingInterval: POLLING_MS / 2,
  })

  const online = !forzarSimulacion && !!data && !error
  const conexion: EstadoConexion = online
    ? 'online'
    : !forzarSimulacion && isLoading && !error
      ? 'conectando'
      : 'simulacion'

  const niveles = useMemo<Niveles>(
    () => (online ? { ...simulados, ...data } : simulados),
    [online, simulados, data],
  )

  const origen = useCallback(
    (id: string): OrigenDato => (online && data && id in data ? 'esp32' : 'simulado'),
    [online, data],
  )

  const pasarASimulacion = useCallback(() => {
    if (!forzarSimulacion) {
      setSimulados(niveles)
      setForzarSimulacion(true)
    }
  }, [forzarSimulacion, niveles])

  const setNivel = useCallback(
    (id: string, nivel: number) => {
      pasarASimulacion()
      setSimulados((prev) => ({ ...prev, [id]: clamp(nivel) }))
    },
    [pasarASimulacion],
  )

  const setTodos = useCallback(
    (nuevos: Niveles) => {
      pasarASimulacion()
      setSimulados(nuevos)
    },
    [pasarASimulacion],
  )

  return {
    niveles,
    origen,
    conexion,
    forzarSimulacion,
    setForzarSimulacion,
    setNivel,
    setTodos,
  }
}
