---
paths:
  - 'app/store/**/*.ts'
---

# Estado con Redux Toolkit

## Qué va en Redux y qué no

| Tipo de estado                                                    | Dónde                                                                   |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Datos del servidor (listas, detalle, catálogos)                   | TanStack Query (o `loader`). **Nunca en Redux.**                        |
| Usuario de la sesión (nombre, rol, área)                          | slice `user`, hidratado desde el loader raíz. Solo lectura en features. |
| Estado de UI compartido entre pantallas (menú colapsado, filtros) | Redux                                                                   |
| Estado local de un componente o de un formulario                  | `useState` en el hook de la feature                                     |
| Tokens, secretos, credenciales                                    | **Nunca** (viven solo en la cookie httpOnly)                            |

## Piezas

- `app/store/index.ts`: `rootReducer` (`combineReducers`), `makeStore`, `RootState`, `AppDispatch` y los hooks tipados `useAppSelector` / `useAppDispatch`. Usa siempre estos hooks (no `useSelector`/`useDispatch` sueltos).
- `makeStore` crea **un store por petición SSR / por app** (en `root.tsx`, dentro de `useState`). No exportes un store singleton de módulo: en el servidor mezclaría usuarios.
- `user` se sincroniza solo: `root.tsx` hace `dispatch(setUserInfo(user))` cada vez que el loader raíz revalida `/me`. No lo modifiques desde features, salvo `setUserInfo(null)` al cerrar sesión (ya lo hace `useCloseSession`, en `features/close-session/hooks/`).

## Slice nuevo

`app/store/reducers/<nombre>Slice.ts`:

```ts
import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export interface FiltersState {
  search: string
}

const initialState: FiltersState = {
  search: '',
}

export const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload
    },
  },
})

export const { setSearch } = filtersSlice.actions

export default filtersSlice.reducer
```

Regístralo en `rootReducer` de `app/store/index.ts` (`filters: filtersReducer`) y úsalo:

```ts
const { search } = useAppSelector((state) => state.filters)
const dispatch = useAppDispatch()
dispatch(setSearch('texto'))
```

## Persistencia opt-in

Por defecto **nada** se guarda en el navegador. Para persistir, edita **solo** `persistWhitelist` en `app/store/persist.config.ts`:

```ts
export const persistWhitelist: Whitelist = {
  ui: ['sidebarCollapsed'], // solo esas claves del slice (slice `ui` de ejemplo)
  // filters: true,                // el slice completo
}
```

- Se guarda en `localStorage` con la clave `app-state:v<PERSIST_VERSION>`. Si cambias la forma de lo persistido, **sube `PERSIST_VERSION`**.
- La guarda de `persistence.ts` descarta claves con nombre sensible (`token`, `secret`, `password`, `jwt`, `session`, `cookie`, `credential`, `authorization`, `apiKey`) y valores con forma de JWT. No la desactives ni la rodees; no nombres así campos que sí quieras persistir.
- Se rehidrata en el cliente **después** de hidratar: el primer render (SSR) usa el `initialState` del slice. No leas `localStorage` en el render para "adelantarte" (rompe la hidratación).
- Al cerrar sesión se borra (`clearPersistedState`). No uses `redux-persist` ni guardes estado de Redux en storage por tu cuenta.

Hoy el store solo tiene el slice `user`; `persistWhitelist` está vacío.
