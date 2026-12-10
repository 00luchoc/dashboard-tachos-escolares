'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PATIO, PATIO_ID, PEINE_POR_ID, PEINES, TACHOS, TACHOS_PATIO } from '@/lib/mapConfig'
import { estiloDe } from '@/lib/estado'
import { ESCENARIOS, escenarioAleatorio, type Niveles } from '@/lib/simulation'
import { Shuffle } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SimulationPanel({
  abierto,
  onAbiertoChange,
  niveles,
  forzarSimulacion,
  onForzarSimulacion,
  onNivel,
  onTodos,
}: {
  abierto: boolean
  onAbiertoChange: (v: boolean) => void
  niveles: Niveles
  forzarSimulacion: boolean
  onForzarSimulacion: (v: boolean) => void
  onNivel: (id: string, nivel: number) => void
  onTodos: (n: Niveles) => void
}) {
  const [peineId, setPeineId] = useState(2)
  const esPatio = peineId === PATIO_ID
  const peine = PEINE_POR_ID.get(peineId)
  const tachosPeine = TACHOS.filter((t) => t.peineId === peineId)
  const grupos = esPatio
    ? [{ id: 'patio', nombre: 'Entrada Patio', tachos: TACHOS_PATIO }]
    : (peine?.aulas ?? []).map((a) => ({
        id: a.id,
        nombre: a.ambiente,
        tachos: tachosPeine.filter((t) => t.aulaId === a.id),
      }))
  const zonas = [
    ...PEINES.map((p) => ({ id: p.id, etiqueta: `P${p.id}` })),
    { id: PATIO_ID, etiqueta: 'Patio' },
  ]

  const llenarPeine = (valor: number) =>
    onTodos({ ...niveles, ...Object.fromEntries(tachosPeine.map((t) => [t.id, valor])) })

  return (
    <Sheet open={abierto} onOpenChange={onAbiertoChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Panel de simulación</SheetTitle>
          <SheetDescription>
            Modificá el llenado de los tachos y la ruta se recalcula al instante.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 p-4">
          <label className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <span className="flex flex-col">
              <span className="text-sm font-medium">Leer API de sensores</span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                Si está activa, los ESP32 reemplazan los valores simulados. Editar un tacho la
                pausa.
              </span>
            </span>
            <Switch
              checked={!forzarSimulacion}
              onCheckedChange={(v) => onForzarSimulacion(!v)}
            />
          </label>

          <Button onClick={() => onTodos(escenarioAleatorio())} className="w-full">
            <Shuffle className="size-4" aria-hidden="true" />
            Generar escenario aleatorio
          </Button>

          <section aria-labelledby="titulo-escenarios" className="flex flex-col gap-2">
            <h3 id="titulo-escenarios" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Escenarios
            </h3>
            <ul className="flex flex-col gap-2">
              {ESCENARIOS.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => onTodos(e.generar())}
                    className="flex w-full flex-col rounded-lg border px-3 py-2 text-left transition-colors hover:border-primary hover:bg-accent"
                  >
                    <span className="text-sm font-medium">{e.nombre}</span>
                    <span className="text-xs text-muted-foreground">{e.descripcion}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="titulo-manual" className="flex flex-col gap-3">
            <h3 id="titulo-manual" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Ajuste manual
            </h3>
            <div role="group" aria-label="Elegir peine o patio" className="grid grid-cols-7 gap-1">
              {zonas.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  aria-pressed={z.id === peineId}
                  onClick={() => setPeineId(z.id)}
                  className={cn(
                    'rounded-md border py-1.5 font-mono text-xs font-medium transition-colors',
                    z.id === peineId ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
                  )}
                >
                  {z.etiqueta}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">
                {esPatio ? PATIO.nombre : peine?.nombre} ·{' '}
                {(esPatio ? PATIO.piso : peine?.piso) === 'PB' ? 'Planta Baja' : 'Planta Alta'}
              </span>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => llenarPeine(0)}>
                  Vaciar
                </Button>
                <Button size="sm" variant="outline" onClick={() => llenarPeine(90)}>
                  Llenar
                </Button>
              </div>
            </div>

            <ul className="flex flex-col gap-4">
              {grupos.map((grupo) => (
                <li key={grupo.id} className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground">{grupo.nombre}</span>
                  {grupo.tachos.map((t) => {
                      const nivel = niveles[t.id] ?? 0
                      return (
                        <div key={t.id} className="flex items-center gap-3">
                          <span className="w-20 shrink-0 font-mono text-xs">{t.id}</span>
                          <Slider
                            className="flex-1"
                            min={0}
                            max={100}
                            step={1}
                            value={[nivel]}
                            onValueChange={(v) => onNivel(t.id, Array.isArray(v) ? v[0] : v)}
                            aria-label={`Nivel de ${t.id}`}
                          />
                          <span
                            className={cn(
                              'w-10 shrink-0 text-right font-mono text-xs font-semibold tabular-nums',
                              estiloDe(nivel).text,
                            )}
                          >
                            {nivel}%
                          </span>
                        </div>
                      )
                    })}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
