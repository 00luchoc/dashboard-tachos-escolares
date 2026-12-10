'use client'

import { ArrowDownRight, ArrowUpRight, Flag, Warehouse } from 'lucide-react'
import type { PisoId } from '@/lib/mapConfig'
import type { PasoRuta, ResultadoRuta } from '@/lib/route'
import { cn } from '@/lib/utils'

function IconoPaso({ paso }: { paso: PasoRuta }) {
  const base = 'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold'
  if (paso.tipo === 'tacho')
    return (
      <span className={cn(base, 'bg-destructive font-mono text-destructive-foreground')}>
        {paso.orden}
      </span>
    )
  if (paso.tipo === 'escalera') {
    const Icono = paso.destino === 'PA' ? ArrowUpRight : ArrowDownRight
    return (
      <span className={cn(base, 'bg-primary text-primary-foreground')}>
        <Icono className="size-4" aria-hidden="true" />
      </span>
    )
  }
  const Icono = paso.tipo === 'inicio' ? Warehouse : Flag
  return (
    <span className={cn(base, 'bg-foreground text-background')}>
      <Icono className="size-3.5" aria-hidden="true" />
    </span>
  )
}

export function RouteSteps({
  ruta,
  activo,
  onActivo,
  onPiso,
}: {
  ruta: ResultadoRuta
  activo: string | null
  onActivo: (id: string | null) => void
  onPiso: (p: PisoId) => void
}) {
  const paradas = ruta.pasos.filter((p) => p.tipo === 'tacho').length

  return (
    <section
      aria-labelledby="titulo-hoja"
      className="flex min-h-0 flex-col gap-3 rounded-xl border bg-card p-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="titulo-hoja" className="text-sm font-semibold">
          Hoja de ruta
        </h2>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {paradas} paradas · {Math.round(ruta.distanciaM)} m
        </span>
      </div>

      {ruta.pasos.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-lg bg-muted px-4 py-10 text-center">
          <p className="text-sm font-medium">No hay tachos críticos</p>
          <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
            Ningún tacho supera el 75%. No hace falta salir a recolectar.
          </p>
        </div>
      ) : (
        <ol className="flex max-h-[34rem] flex-col overflow-y-auto pr-1">
          {ruta.pasos.map((paso, i) => {
            const id = paso.tipo === 'tacho' ? paso.tacho.id : null
            const esActivo = id !== null && id === activo
            const contenido = (
              <>
                <div className="flex flex-col items-center self-stretch">
                  <IconoPaso paso={paso} />
                  {i < ruta.pasos.length - 1 && (
                    <span className="w-px flex-1 bg-border" aria-hidden="true" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 items-start justify-between gap-2 pb-4 pt-1">
                  <div className="flex min-w-0 flex-col">
                    <span
                      className={cn(
                        'text-sm leading-snug text-pretty',
                        paso.tipo === 'escalera' && 'font-medium text-primary',
                      )}
                    >
                      {paso.texto}
                    </span>
                    {paso.tipo === 'tacho' && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {paso.tacho.id} · {paso.tacho.tipo}
                      </span>
                    )}
                  </div>
                  {paso.tipo === 'tacho' && (
                    <span className="shrink-0 rounded-md bg-destructive/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-destructive tabular-nums">
                      {paso.nivel}%
                    </span>
                  )}
                </div>
              </>
            )

            return (
              <li key={`${paso.tipo}-${i}`}>
                {id ? (
                  <button
                    type="button"
                    onClick={() => onPiso(paso.piso)}
                    onMouseEnter={() => {
                      onPiso(paso.piso)
                      onActivo(id)
                    }}
                    onMouseLeave={() => onActivo(null)}
                    onFocus={() => {
                      onPiso(paso.piso)
                      onActivo(id)
                    }}
                    onBlur={() => onActivo(null)}
                    className={cn(
                      'flex w-full gap-3 rounded-md px-1 text-left transition-colors',
                      esActivo ? 'bg-accent' : 'hover:bg-muted',
                    )}
                  >
                    {contenido}
                  </button>
                ) : (
                  <div className="flex gap-3 px-1">{contenido}</div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
