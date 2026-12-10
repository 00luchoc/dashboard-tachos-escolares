'use client'

import { useMemo, useState } from 'react'
import { useEstadoTachos } from '@/hooks/use-estado-tachos'
import { TACHOS, UMBRAL_CRITICO, type PisoId } from '@/lib/mapConfig'
import { calcularRuta } from '@/lib/route'
import { escenarioAleatorio } from '@/lib/simulation'
import { DashboardHeader } from './dashboard-header'
import { FloorMap } from './floor-map'
import { KpiCards } from './kpi-cards'
import { PeineStatus } from './peine-status'
import { RouteSteps } from './route-steps'
import { SimulationPanel } from './simulation-panel'

export function Dashboard() {
  const estado = useEstadoTachos()
  const { niveles } = estado
  const [piso, setPiso] = useState<PisoId>('PB')
  const [activo, setActivo] = useState<string | null>(null)
  const [panelAbierto, setPanelAbierto] = useState(false)

  const ruta = useMemo(() => calcularRuta(niveles), [niveles])

  const criticosPorPiso = useMemo(() => {
    const cuenta = { PB: 0, PA: 0 }
    for (const t of TACHOS) if ((niveles[t.id] ?? 0) >= UMBRAL_CRITICO) cuenta[t.piso]++
    return cuenta
  }, [niveles])

  return (
    <div className="flex min-h-dvh flex-col">
      <DashboardHeader
        conexion={estado.conexion}
        panelAbierto={panelAbierto}
        onTogglePanel={() => setPanelAbierto((v) => !v)}
        onAleatorio={() => estado.setTodos(escenarioAleatorio())}
      />
      <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:px-6">
        <KpiCards
          criticos={criticosPorPiso.PB + criticosPorPiso.PA}
          criticosPorPiso={criticosPorPiso}
          ruta={ruta}
        />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <FloorMap
            piso={piso}
            onPisoChange={setPiso}
            niveles={niveles}
            ruta={ruta}
            criticosPorPiso={criticosPorPiso}
            activo={activo}
            onActivo={setActivo}
          />
          <RouteSteps ruta={ruta} activo={activo} onActivo={setActivo} onPiso={setPiso} />
        </div>
        <PeineStatus niveles={niveles} origen={estado.origen} />
      </main>
      <SimulationPanel
        abierto={panelAbierto}
        onAbiertoChange={setPanelAbierto}
        niveles={niveles}
        forzarSimulacion={estado.forzarSimulacion}
        onForzarSimulacion={estado.setForzarSimulacion}
        onNivel={estado.setNivel}
        onTodos={estado.setTodos}
      />
    </div>
  )
}
