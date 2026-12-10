'use client'

import {
  DEPOSITO,
  GIMNASIO,
  HALL,
  PATIO,
  PATIO_ID,
  PEINES,
  hallDe,
  PLANOS,
  TACHOS,
  VIEWBOX,
  estadoNivel,
  type PeineConfig,
  type PisoId,
} from '@/lib/mapConfig'
import { ESTILO_ESTADO } from '@/lib/estado'
import type { Punto, ResultadoRuta } from '@/lib/route'
import type { Niveles } from '@/lib/simulation'
import { cn } from '@/lib/utils'

const halo = {
  paintOrder: 'stroke',
  stroke: 'var(--card)',
  strokeWidth: 5,
  strokeLinejoin: 'round',
} as const

/** Distancia aproximada (en unidades del viewBox) entre flechas consecutivas. */
const PASO_FLECHA = 110
const VELOCIDAD_PUNTO = 180

type Flecha = { x: number; y: number; angulo: number }

const flechasDe = (pts: Punto[]): Flecha[] =>
  pts.slice(1).flatMap((p, i) => {
    const a = pts[i]
    const dx = p.x - a.x
    const dy = p.y - a.y
    const largo = Math.hypot(dx, dy)
    if (largo < 34) return []
    const cantidad = Math.max(1, Math.floor(largo / PASO_FLECHA))
    const angulo = (Math.atan2(dy, dx) * 180) / Math.PI
    return Array.from({ length: cantidad }, (_, j) => {
      const f = (j + 0.5) / cantidad
      return { x: a.x + dx * f, y: a.y + dy * f, angulo }
    })
  })

const largoDe = (pts: Punto[]) =>
  pts.slice(1).reduce((acc, p, i) => acc + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0)

function SelectorPiso({
  piso,
  onChange,
  criticosPorPiso,
}: {
  piso: PisoId
  onChange: (p: PisoId) => void
  criticosPorPiso: Record<PisoId, number>
}) {
  return (
    <div role="tablist" aria-label="Seleccionar planta" className="inline-flex rounded-lg bg-muted p-1">
      {(Object.keys(PLANOS) as PisoId[]).map((id) => {
        const activo = id === piso
        const n = criticosPorPiso[id]
        return (
          <button
            key={id}
            role="tab"
            aria-selected={activo}
            onClick={() => onChange(id)}
            className={cn(
              'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              activo ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {PLANOS[id].nombre}
            <span
              className={cn(
                'min-w-5 rounded-full px-1.5 py-0.5 font-mono text-xs tabular-nums',
                n > 0 ? 'bg-destructive text-destructive-foreground' : 'bg-background text-muted-foreground',
              )}
              aria-label={`${n} tachos llenos`}
            >
              {n}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Leyenda() {
  const items = [
    { clase: ESTILO_ESTADO.vacio.bg, texto: 'Vacío (<40%)' },
    { clase: ESTILO_ESTADO.medio.bg, texto: 'Medio (40–74%)' },
    { clase: ESTILO_ESTADO.lleno.bg, texto: 'Lleno (≥75%)' },
  ]
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
      {items.map((i) => (
        <li key={i.texto} className="flex items-center gap-1.5">
          <span className={cn('size-2.5 rounded-full', i.clase)} aria-hidden="true" />
          {i.texto}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 24 10" className="h-2.5 w-6 text-primary" aria-hidden="true">
          <path d="M1 5h16" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
          <path d="M15 1l7 4-7 4z" fill="currentColor" />
        </svg>
        Ruta óptima y sentido de marcha
      </li>
    </ul>
  )
}

function PatioYGimnasio({ visitado }: { visitado: boolean }) {
  const { x, y, w, h } = PATIO.rect
  const izq = PATIO.entrada.x - PATIO.entrada.ancho / 2
  const der = PATIO.entrada.x + PATIO.entrada.ancho / 2
  const g = GIMNASIO.rect
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} className="fill-accent" fillOpacity={0.45} />
      <path
        d={`M${izq} ${y + h} L${x} ${y + h} L${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${der} ${y + h}`}
        fill="none"
        className="stroke-border"
        strokeWidth={2}
        strokeDasharray="8 6"
      />
      <rect
        x={PATIO.entrada.x - 60}
        y={32}
        width={120}
        height={36}
        rx={18}
        className={visitado ? 'fill-primary' : 'fill-card stroke-border'}
        strokeWidth={2}
      />
      <text
        x={PATIO.entrada.x}
        y={56}
        textAnchor="middle"
        fontSize={18}
        fontWeight={600}
        className={visitado ? 'fill-primary-foreground' : 'fill-muted-foreground'}
      >
        {PATIO.nombre}
      </text>
      <text
        x={x + w / 2}
        y={y + h / 2}
        textAnchor="middle"
        fontSize={15}
        fontWeight={600}
        letterSpacing={3}
        className="fill-accent-foreground"
        opacity={0.6}
      >
        PATIO
      </text>
      <text
        x={PATIO.entrada.x}
        y={y + h - 92}
        textAnchor="middle"
        fontSize={13}
        fontWeight={600}
        className="fill-muted-foreground"
        style={halo}
      >
        Entrada Patio
      </text>

      <rect x={g.x} y={g.y} width={g.w} height={g.h} className="fill-muted stroke-border" strokeWidth={2} />
      <text
        x={g.x + g.w / 2}
        y={g.y + g.h / 2}
        textAnchor="middle"
        fontSize={15}
        fontWeight={600}
        letterSpacing={3}
        className="fill-muted-foreground"
        transform={`rotate(-90 ${g.x + g.w / 2} ${g.y + g.h / 2})`}
      >
        GIMNASIO
      </text>
    </g>
  )
}

function PlanoBase({
  piso,
  peines,
  visitados,
  patioVisitado,
}: {
  piso: PisoId
  peines: PeineConfig[]
  visitados: number[]
  patioVisitado: boolean
}) {
  const hall = hallDe(piso)
  return (
    <g aria-hidden="true">
      {piso === PATIO.piso && <PatioYGimnasio visitado={patioVisitado} />}
      <rect x={hall.x} y={hall.y} width={hall.w} height={hall.h} rx={10} className="fill-muted stroke-border" strokeWidth={2} />
      <text
        x={HALL.x + 14}
        y={HALL.y + 22}
        fontSize={13}
        fontWeight={600}
        letterSpacing={1.5}
        className="fill-muted-foreground"
        style={{ ...halo, stroke: 'var(--muted)' }}
      >
        HALL CENTRAL
      </text>

      {peines.map((p) => {
        const visitado = visitados.includes(p.id)
        return (
          <g key={p.id}>
            <rect
              x={p.pasillo.x}
              y={p.pasillo.y}
              width={p.pasillo.w}
              height={p.pasillo.h + 2}
              className="fill-muted"
            />
            <line
              x1={p.pasillo.x}
              y1={p.pasillo.y}
              x2={p.pasillo.x}
              y2={HALL.y}
              className="stroke-border"
              strokeWidth={2}
            />
            {p.aulas.map((a) => (
              <g key={a.id}>
                <rect
                  x={a.rect.x}
                  y={a.rect.y}
                  width={a.rect.w}
                  height={a.rect.h}
                  className="fill-card stroke-border"
                  strokeWidth={2}
                />
                <text
                  x={a.rect.x + 14}
                  y={a.rect.y + 24}
                  fontSize={14}
                  fontWeight={500}
                  className="fill-muted-foreground"
                >
                  {a.ambiente}
                </text>
              </g>
            ))}

            <rect
              x={p.galeriaX - 60}
              y={32}
              width={120}
              height={36}
              rx={18}
              className={visitado ? 'fill-primary' : 'fill-card stroke-border'}
              strokeWidth={2}
            />
            <text
              x={p.galeriaX}
              y={56}
              textAnchor="middle"
              fontSize={18}
              fontWeight={600}
              className={visitado ? 'fill-primary-foreground' : 'fill-muted-foreground'}
            >
              {p.nombre}
            </text>
            {!visitado && (
              <text x={p.galeriaX + 74} y={56} fontSize={14} className="fill-muted-foreground">
                Omitido
              </text>
            )}
          </g>
        )
      })}
    </g>
  )
}

export function FloorMap({
  piso,
  onPisoChange,
  niveles,
  ruta,
  criticosPorPiso,
  activo,
  onActivo,
}: {
  piso: PisoId
  onPisoChange: (p: PisoId) => void
  niveles: Niveles
  ruta: ResultadoRuta
  criticosPorPiso: Record<PisoId, number>
  activo: string | null
  onActivo: (id: string | null) => void
}) {
  const tramos = ruta.tramos.filter((t) => t.piso === piso)
  const tachos = TACHOS.filter((t) => t.piso === piso)
  const peines = PEINES.filter((p) => p.piso === piso)
  const destino = piso === 'PB' ? 'Planta Alta' : 'Planta Baja'

  const escalerasEnPiso = tramos.flatMap((t) =>
    [t.puntos[0], t.puntos[t.puntos.length - 1]].filter(
      (p) => !(p.x === DEPOSITO.x && p.y === DEPOSITO.y),
    ),
  )

  return (
    <section
      aria-labelledby="titulo-mapa"
      className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 id="titulo-mapa" className="text-sm font-semibold">
            Plano con ruta óptima
          </h2>
          <p className="text-xs text-muted-foreground">
            Solo se recorren los tachos críticos, en orden numerado. Las flechas indican el sentido.
          </p>
        </div>
        <SelectorPiso piso={piso} onChange={onPisoChange} criticosPorPiso={criticosPorPiso} />
      </div>

      <div
        className="w-full overflow-hidden rounded-lg border bg-background"
        style={{ aspectRatio: `${VIEWBOX.width} / ${VIEWBOX.height}` }}
      >
        <svg
          viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
          className="size-full"
          role="group"
          aria-label={`Plano, tachos y ruta en ${PLANOS[piso].nombre}`}
        >
          <PlanoBase
            piso={piso}
            peines={peines}
            visitados={ruta.peinesVisitados}
            patioVisitado={ruta.patioVisitado}
          />

          {tramos.map((t, i) => {
            const pts = t.puntos.map((p) => `${p.x},${p.y}`).join(' ')
            const d = `M${t.puntos.map((p) => `${p.x} ${p.y}`).join(' L')}`
            const dur = Math.max(4, largoDe(t.puntos) / VELOCIDAD_PUNTO)
            return (
              <g key={`${piso}-${i}-${pts}`} aria-hidden="true">
                <polyline
                  points={pts}
                  fill="none"
                  className="stroke-card"
                  strokeWidth={12}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <polyline
                  points={pts}
                  fill="none"
                  className="ruta-flujo stroke-primary"
                  strokeWidth={5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {flechasDe(t.puntos).map((f, j) => (
                  <path
                    key={j}
                    d="M-8 -7 L9 0 L-8 7 Z"
                    transform={`translate(${f.x} ${f.y}) rotate(${f.angulo})`}
                    className="fill-primary stroke-card"
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                ))}
                <circle r={7} className="fill-primary stroke-card motion-reduce:hidden" strokeWidth={3}>
                  <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={d} />
                </circle>
              </g>
            )
          })}

          {escalerasEnPiso.map((p, i) => (
            <g key={`esc-${i}`} aria-hidden="true">
              <circle cx={p.x} cy={p.y} r={13} className="fill-primary stroke-card" strokeWidth={3} />
              <path
                d={`M${p.x - 6} ${p.y + 5} h4 v-4 h4 v-4 h4`}
                fill="none"
                className="stroke-primary-foreground"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x={p.x + 22}
                y={p.y + 5}
                fontSize={15}
                fontWeight={600}
                className="fill-primary"
                style={halo}
              >
                {`Escalera a ${destino}`}
              </text>
            </g>
          ))}

          {piso === DEPOSITO.piso && (
            <g aria-label={DEPOSITO.nombre} role="img">
              <rect
                x={DEPOSITO.x - 18}
                y={DEPOSITO.y - 18}
                width={36}
                height={36}
                rx={8}
                className="fill-foreground stroke-card"
                strokeWidth={3}
              />
              <text
                x={DEPOSITO.x}
                y={DEPOSITO.y + 6}
                textAnchor="middle"
                fontSize={17}
                fontWeight={700}
                className="fill-card"
              >
                D
              </text>
              <text
                x={DEPOSITO.x + 22}
                y={HALL.y + HALL.h - 12}
                textAnchor="end"
                fontSize={13}
                fontWeight={600}
                className="fill-foreground"
                style={halo}
              >
                Depósito Maestranza
              </text>
            </g>
          )}

          {tachos.map((t) => {
            const nivel = niveles[t.id] ?? 0
            const estado = estadoNivel(nivel)
            const orden = ruta.ordenPorTacho.get(t.id)
            const esActivo = activo === t.id
            return (
              <g
                key={t.id}
                role="img"
                aria-label={`Tacho ${t.id}: ${nivel}%${orden ? `, parada ${orden}` : ''}`}
                onMouseEnter={() => onActivo(t.id)}
                onMouseLeave={() => onActivo(null)}
                className="cursor-default"
              >
                <title>{`${t.id} · ${t.tipo} · ${nivel}%`}</title>
                {esActivo && (
                  <circle cx={t.x} cy={t.y} r={14} className="pulso-tacho fill-destructive" />
                )}
                {orden ? (
                  <>
                    <circle
                      cx={t.x}
                      cy={t.y}
                      r={esActivo ? 18 : 15}
                      className="fill-destructive stroke-card transition-all"
                      strokeWidth={3}
                    />
                    <text
                      x={t.x}
                      y={t.y + 5}
                      textAnchor="middle"
                      fontSize={orden > 9 ? 12 : 14}
                      fontWeight={700}
                      className="fill-destructive-foreground"
                    >
                      {orden}
                    </text>
                  </>
                ) : (
                  <circle
                    cx={t.x}
                    cy={t.y}
                    r={esActivo ? 12 : 9}
                    className={cn(ESTILO_ESTADO[estado].fill, 'stroke-card transition-all')}
                    strokeWidth={3}
                  />
                )}
                {t.peineId === PATIO_ID && (
                  <text
                    x={t.x}
                    y={t.y - 24}
                    textAnchor="middle"
                    fontSize={13}
                    fontWeight={700}
                    className={cn('font-mono', ESTILO_ESTADO[estado].fill)}
                    style={halo}
                  >
                    {`${nivel}%`}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <Leyenda />
    </section>
  )
}
