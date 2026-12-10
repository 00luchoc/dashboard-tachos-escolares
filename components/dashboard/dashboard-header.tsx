import { FlaskConical, Shuffle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { API_HOST, type EstadoConexion } from '@/hooks/use-estado-tachos'
import { cn } from '@/lib/utils'

const TEXTO_CONEXION: Record<EstadoConexion, string> = {
  online: 'Online',
  conectando: 'Conectando…',
  simulacion: 'Modo Simulación',
}

export function DashboardHeader({
  conexion,
  panelAbierto,
  onTogglePanel,
  onAleatorio,
}: {
  conexion: EstadoConexion
  panelAbierto: boolean
  onTogglePanel: () => void
  onAleatorio: () => void
}) {
  return (
    <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Trash2 className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-base font-semibold leading-tight text-balance">
              Recolección Escolar
            </h1>
            <p className="text-xs text-muted-foreground">
              Nivel de tachos en tiempo real · Ruta óptima de maestranza
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs"
          >
            <span className="relative flex size-2">
              {conexion === 'online' && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              )}
              <span
                className={cn(
                  'relative inline-flex size-2 rounded-full',
                  conexion === 'online' && 'bg-primary',
                  conexion === 'conectando' && 'bg-empty',
                  conexion === 'simulacion' && 'bg-warning',
                )}
              />
            </span>
            <span className="font-mono text-muted-foreground">{API_HOST}</span>
            <span className="font-medium">— {TEXTO_CONEXION[conexion]}</span>
          </div>
          <Button size="sm" onClick={onAleatorio}>
            <Shuffle className="size-4" aria-hidden="true" />
            Generar escenario aleatorio
          </Button>
          <Button
            variant={panelAbierto ? 'secondary' : 'outline'}
            size="sm"
            onClick={onTogglePanel}
            aria-expanded={panelAbierto}
          >
            <FlaskConical className="size-4" aria-hidden="true" />
            Simulación
          </Button>
        </div>
      </div>
    </header>
  )
}
