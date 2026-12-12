---
paths:
  - 'app/**/*.tsx'
  - 'app/styles/**/*.css'
---

# UI y estilos

## Quién hace qué

| Herramienta                                | Para qué                                                                                                                                                                                |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **antd 6**                                 | Controles e interacción: `Button`, `Input`, `Input.Password`, `Alert`, `Table`, `Spin`, `Badge`, `Divider`, `Modal` (vía `ModalCustom`). Tema global en `ConfigProvider` de `root.tsx`. |
| **Tailwind 4** (clases en JSX)             | Layout, espaciado, tipografía, colores y estados. Es la forma por defecto de dar estilo.                                                                                                |
| **CSS de tema** (`app/styles/theme.*.css`) | Tokens con `@theme` que generan utilidades Tailwind.                                                                                                                                    |
| `app/styles/global.css`                    | Reset, fuentes, scrollbar y overrides globales de clases `.ant-*`. Solo para cambios que apliquen a toda la app.                                                                        |
| `react-icons`                              | Iconos (`react-icons/fi`, `fa6`, `io5`, `ai`, `lu`).                                                                                                                                    |

No hay CSS por componente ni CSS Modules: no crees archivos `.css` nuevos para una pantalla; usa clases Tailwind. Tailwind 4 no tiene `tailwind.config.js`: los tokens se declaran en `@theme` dentro de `app/styles/`, y `index.css` los importa.

## Tokens del tema (prefiere estos a colores sueltos)

- Colores (`theme.colors.css`): `primary`, `primary-100…500`, `secondary`, `secondary-100…500`, `background`, `surface`, `text`, `black-100…500` (grises de texto/bordes), `warning-green|red|yellow[-80|-40|-300]`. Ej.: `bg-primary`, `text-text`, `text-black-300`, `border-black-100`, `bg-background`.
- Breakpoints (`theme.media.css`): `tablet:` (600px), `desktop:` (1200px), `ultrawide:` (1920px). Ej.: `grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3`.
- Espaciado (`theme.spacing.css`): `spacing-0.5-r`, `spacing-1-r`, `spacing-1.5-r`, `spacing-2-r` (ej. `px-spacing-2-r`).
- Fuentes (`theme.font.css`): `font-AktivBold`, `font-BariolRegular`… (la fuente global es Bariol).
- Sombra: `shadow-button`.
- Si necesitas un color nuevo de marca, agrégalo como token en `theme.colors.css`, no como `bg-[#hex]` repetido.

## Combinar antd y Tailwind

- Para sobrescribir estilos de un componente antd usa clases Tailwind con `!` al final (importante en Tailwind 4), como en el repo:

  ```tsx
  <Button
    type="primary"
    htmlType="submit"
    className="w-full! h-[3.2rem]! rounded-xl! shadow-md!"
    loading={loading}
  >
    Iniciar sesión
  </Button>
  ```

- Modales: `ModalCustom` (`~/shared/components/custom-modal/ModalCustom`), que renderiza tu contenido sin el chrome de antd; tú pones fondo y bordes con Tailwind.
- Tablas: `Table` de antd con columnas desde un hook `useXxxColumns` (`TableProps<T>['columns']` en `useMemo`). `TableCustom` existe en `shared/components/custom-table/` (envoltorio con estados vacío/cargando) pero aún no se usa.
- Carga: prop `loading` de antd (`Button`, `Table`) o `Spin`.

## Toasts

`notifyToast(mensaje, 'success' | 'error' | 'warning')` de `~/shared/utils/toast.utils` (react-toastify; el `ToastContainer` ya está en `root.tsx`). Se llaman desde los hooks de la feature, no desde la página. Errores de formularios de servidor (login): `Alert` de antd con el `error` de la action.

## Componentes

- Componentes funcionales con `export default`; los que reciben props estables suelen envolverse en `memo` (`export default memo(LoginModule)`).
- La página no tiene lógica: desestructura lo que devuelve `use<Feature>()` y pinta.
- Formato: sin `;`, comillas simples en TS (en JSX los atributos van con comillas dobles, como hace Prettier).
- La app usa `<meta name="viewport" content="width=1280">` (layout de escritorio). No asumas diseño móvil salvo que se pida.
- Modo oscuro: no está terminado. `root.tsx` pone la clase `dark` en `<html>` y hay tokens `*-d`, pero no hay `@custom-variant dark` (en Tailwind 4 `dark:` sigue a `prefers-color-scheme`, no a la clase) y las páginas no tienen estilos oscuros. No lo des por soportado ni agregues `dark:` sin que se pida.
