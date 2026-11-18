# 0002 — Paleta de color de la interfaz

- **Estado:** aceptada (en evaluación visual)
- **Fecha:** 2026-11-18

## Contexto

Los controles flotan sobre renders y videos con cielo azul, nubes blancas y fachadas claras. Con `--secondary` en celeste claro (`#e4f5fd`), los botones se confundían con el cielo y la interfaz se percibía fría y "tecnológica" en lugar de inmobiliaria.

## Decisión

| Token | Antes | Ahora | Uso |
| --- | --- | --- | --- |
| `--secondary` | `#e4f5fd` | `#ffffff` | Superficie de botones y paneles sobre las escenas |
| `--accent` | `#e4f5fd` | `#eef1f6` | Hover de botones `ghost` y `outline` |
| `--sidebar-accent` | `#e4f5fd` | `#eef1f6` | Consistencia con `--accent` |

- **Azul marino** (`--primary` / `--brand-primary`) se mantiene para el texto, los íconos y los estados activos (opción seleccionada, filtro activo).
- **Celeste del logo** (`--brand-secondary` / `--ring`) queda solo como detalle: líneas decorativas, foco del teclado y selección de texto.
- El modo oscuro no cambia.

## Consecuencias

- Los estados activos que antes eran "blanco sobre celeste" pasan a azul marino con texto blanco (`SceneSwitcher` y los chips del mapa).
- Los hovers que usaban `bg-secondary` sobre superficies claras usan `bg-muted`, para que se sigan notando sobre blanco.
- Se evalúa a futuro un acento cálido (arena o bronce) para destacar acciones puntuales.

## Superficies de vidrio (glass)

Los controles y paneles que flotan sobre las escenas usan un vidrio esmerilado sutil, definido una sola vez en `app/styles/global.css`:

| Token | Valor | Uso |
| --- | --- | --- |
| `--glass-bg` | blanco al 62 % | Botones y superficies flotantes |
| `--glass-bg-strong` | blanco al 82 % | Paneles con texto largo: menú, modales, lista del mapa |
| `--glass-border` | blanco al 55 % | Borde de 1 px |
| `--glass-blur` | 14 px | Desenfoque del fondo, con saturación al 140 % |
| `--glass-shadow` | sombra suave + brillo interior de 1 px | Profundidad sin peso visual |

- **Utilidades:** `glass` aplica la superficie; `glass-strong` la vuelve más opaca.
- **Botón:** variante `glass` en `shared/ui/button-variants.ts`.
- **Excepción:** el botón principal "Explorar el edificio" sigue en azul marino sólido, para destacar como acción principal.
- **Ajuste global:** cambiar estos tokens modifica todas las superficies a la vez.
