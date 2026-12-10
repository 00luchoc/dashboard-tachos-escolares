import { Footprints, Layers, Route, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { PEINES, TACHOS } from '@/lib/mapConfig'
import type { ResultadoRuta } from '@/lib/route'

function Kpi({
  titulo,
  icono,
  valor,
  detalle,
  children,
}: {
  titulo: string
  icono: ReactNode
  valor: ReactNode
  detalle: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs font-medium uppercase tracking-wide">{titulo}</span>
        {icono}
      </div>
      <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums">{valor}</div>
      <div className="flex flex-col gap-2 text-xs leading-relaxed text-muted-foreground">
        {detalle}
        {children}
      </div>
    </div>
  )
}

export function KpiCards({
  criticos,
  criticosPorPiso,
  ruta,
}: {
  criticos: number
  criticosPorPiso: { PB: number; PA: number }
  ruta: ResultadoRuta
}) {
  const omitidos = PEINES.filter((p) => !ruta.peinesVisitados.includes(p.id))
  const iconClass = 'size-4'

  return (
    <section aria-label="Indicadores principales" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi
        titulo="Tachos críticos"
        icono={<TriangleAlert className={iconClass} aria-hidden="true" />}
        valor={
          <span className={criticos > 0 ? 'text-destructive' : undefined}>
            {criticos}
            <span className="text-base font-normal text-muted-foreground"> / {TACHOS.length}</span>
          </span>
        }
        detalle={`≥75% · ${criticosPorPiso.PB} en PB, ${criticosPorPiso.PA} en PA`}
      />
      <Kpi
        titulo="Peines omitidos"
        icono={<Layers className={iconClass} aria-hidden="true" />}
        valor={
          <>
            {omitidos.length}
            <span className="text-base font-normal text-muted-foreground"> / {PEINES.length}</span>
          </>
        }
        detalle={
          omitidos.length === 0 ? (
            'Hay que recorrer todos los peines'
          ) : (
            <ul className="flex flex-wrap gap-1" aria-label="Peines que no hace falta recorrer">
              {omitidos.map((p) => (
                <li key={p.id} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-foreground">
                  P{p.id}
                </li>
              ))}
            </ul>
          )
        }
      />
      <Kpi
        titulo="Distancia estimada"
        icono={<Route className={iconClass} aria-hidden="true" />}
        valor={
          <>
            {Math.round(ruta.distanciaM)}
            <span className="text-base font-normal text-muted-foreground"> m</span>
          </>
        }
        detalle={`Recorrido completo: ${Math.round(ruta.distanciaCompletaM)} m`}
      />
      <Kpi
        titulo="Ahorro de recorrido"
        icono={<Footprints className={iconClass} aria-hidden="true" />}
        valor={
          <span className="text-primary">
            {Math.round(ruta.ahorroPct)}
            <span className="text-base font-normal">%</span>
          </span>
        }
        detalle="Frente a revisar toda la escuela"
      >
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Ahorro de recorrido"
          aria-valuenow={Math.round(ruta.ahorroPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${ruta.ahorroPct}%` }}
          />
        </div>
      </Kpi>
    </section>
  )
}
