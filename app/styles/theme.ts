import themeColors from './theme.colors.css?raw'

/**
 * Lee un token de color de `theme.colors.css` (fuente de verdad de los
 * colores). Así el tema de antd (ConfigProvider en root.tsx) y las
 * utilidades de Tailwind (`bg-primary`, `text-primary`…) usan el mismo
 * valor. antd necesita el color literal (#hex) para calcular su paleta
 * derivada (hover, active, bordes), por eso no basta con `var(--color-*)`.
 */
const readColorToken = (name: string): string => {
  const match = themeColors.match(
    new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{3,8})\\s*;`),
  )
  if (!match) {
    throw new Error(
      `[theme] No se encontró --color-${name} (#hex) en theme.colors.css`,
    )
  }
  return match[1]
}

export const PRIMARY_COLOR = readColorToken('primary')
