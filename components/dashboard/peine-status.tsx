'use client'

import { useState } from 'react'
import type { OrigenDato } from '@/hooks/use-estado-tachos'
import {
  PATIO,
  PEINES,
  PLANOS,
  TACHOS,
  TACHOS_PATIO,
  UMBRAL_CRITICO,
  type PisoId,
  type TachoConfig,
} from '@/lib/mapConfig'
import { estiloDe } from '@/lib/estado'
import type { Niveles } from '@/lib/simulation'
import { cn } from '@/lib/utils'

type Filtro = 'todos' | PisoId

const FILTROS: { id: Filtro; texto: string }[] = [
  { id: 'todos', texto: 'Todos' },
  { id: 'PB', texto: 'Planta Baja' },
  { id: 'PA', texto: 'Planta Alta' },
]

function FilaTacho({ tacho, nivel, esSensor }: { tacho: TachoConfig; nivel: number; esSensor: boolean }) {
  const estilo = estiloDe(nivel)
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 font-mono text-xs">{tacho.id}</span>
      <div
        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`Llenado de ${tacho.id}`}
        aria-valuenow={nivel}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-500', estilo.bg)}
          style={{ width: `${nivel}%` }}
        />
      </div>
      <span className={cn('w-10 shrink-0 text-right font-mono text-xs font-semibold tabular-nums', estilo.text)}>
        {nivel}%
      </span>
      <span
        className={cn(
          'w-14 shrink-0 rounded px-1 py-0.5 text-center text-[11px] font-medium',
          esSensor ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
        )}
        title={esSensor ? 'Dato real del sensor ESP32' : 'Valor simulado'}
      >
        {esSensor ? 'ESP32' : 'Simul.'}
      </span>
    </div>
  )
}

function EncabezadoZona({
  titulo,
  subtitulo,
  tachos,
  niveles,
}: {
  titulo: string
  subtitulo: string
  tachos: TachoConfig[]
  niveles: Niveles
}) {
  const llenos = tachos.filter((t) => (niveles[t.id] ?? 0) >= UMBRAL_CRITICO).length
  const promedio = Math.round(tachos.reduce((a, t) => a + (niveles[t.id] ?? 0), 0) / tachos.length)
  return (
    <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
      <div className="flex flex-col">
        <h3 className="text-sm font-semibold">{titulo}</h3>
        <span className="text-xs text-muted-foreground">
          {subtitulo} · promedio {promedio}%
        </span>
      </div>
      <span
        className={cn(
          'rounded-full px-2 py-0.5 text-xs font-medium',
          llenos > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground',
        )}
      >
        {llenos > 0 ? `${llenos} ${llenos === 1 ? 'lleno' : 'llenos'}` : 'Se omite'}
      </span>
    </header>
  )
}

export function PeineStatus({
  niveles,
  origen,
}: {
  niveles: Niveles
  origen: (id: string) => OrigenDato
}) {
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const peines = PEINES.filter((p) => filtro === 'todos' || p.piso === filtro)

  return (
    <section aria-labelledby="titulo-peines" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col">
          <h2 id="titulo-peines" className="text-sm font-semibold">
            Estado por peine
          </h2>
          <p className="text-xs text-muted-foreground">
            2 tachos por aula · ID con formato Peine-Aula-Tacho
          </p>
        </div>
        <div role="group" aria-label="Filtrar por planta" className="inline-flex rounded-lg bg-muted p-1">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                filtro === f.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {f.texto}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {peines.map((peine) => {
          const tachos = TACHOS.filter((t) => t.peineId === peine.id)
          return (
            <article key={peine.id} className="flex flex-col rounded-xl border bg-card">
              <EncabezadoZona
                titulo={peine.nombre}
                subtitulo={PLANOS[peine.piso].nombre}
                tachos={tachos}
                niveles={niveles}
              />
              <ul className="flex flex-col divide-y">
                {peine.aulas.map((aula) => (
                  <li key={aula.id} className="flex flex-col gap-2 px-4 py-2.5">
                    <span className="text-xs font-medium text-muted-foreground">{aula.ambiente}</span>
                    {tachos
                      .filter((t) => t.aulaId === aula.id)
                      .map((t) => (
                        <FilaTacho
                          key={t.id}
                          tacho={t}
                          nivel={niveles[t.id] ?? 0}
                          esSensor={origen(t.id) === 'esp32'}
                        />
                      ))}
                  </li>
                ))}
              </ul>
            </article>
          )
        })}

        {(filtro === 'todos' || filtro === PATIO.piso) && (
          <article className="flex flex-col self-start rounded-xl border bg-card">
            <EncabezadoZona
              titulo={`${PATIO.nombre} (${PLANOS[PATIO.piso].nombre})`}
              subtitulo="Entrada desde el Hall Central"
              tachos={TACHOS_PATIO}
              niveles={niveles}
            />
            <div className="flex flex-col gap-2 px-4 py-2.5">
              <span className="text-xs font-medium text-muted-foreground">Entrada Patio</span>
              {TACHOS_PATIO.map((t) => (
                <FilaTacho
                  key={t.id}
                  tacho={t}
                  nivel={niveles[t.id] ?? 0}
                  esSensor={origen(t.id) === 'esp32'}
                />
              ))}
            </div>
          </article>
        )}
      </div>
    </section>
  )
}
