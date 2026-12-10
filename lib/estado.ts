import { estadoNivel, type NivelEstado } from './mapConfig'

export const ESTILO_ESTADO: Record<
  NivelEstado,
  { etiqueta: string; fill: string; bg: string; text: string; soft: string }
> = {
  vacio: {
    etiqueta: 'Vacío',
    fill: 'fill-empty',
    bg: 'bg-empty',
    text: 'text-muted-foreground',
    soft: 'bg-muted text-muted-foreground',
  },
  medio: {
    etiqueta: 'Medio',
    fill: 'fill-warning',
    bg: 'bg-warning',
    text: 'text-warning-foreground',
    soft: 'bg-warning/15 text-warning-foreground',
  },
  lleno: {
    etiqueta: 'Lleno',
    fill: 'fill-destructive',
    bg: 'bg-destructive',
    text: 'text-destructive',
    soft: 'bg-destructive/10 text-destructive',
  },
}

export const estiloDe = (nivel: number) => ESTILO_ESTADO[estadoNivel(nivel)]
