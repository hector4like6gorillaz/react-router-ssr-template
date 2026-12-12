---
paths:
  - "app/features/*/api/**/*.ts"
  - "app/features/*/hooks/**/*.{ts,tsx}"
  - "app/features/*/pages/**/*.tsx"
  - "app/features/*/interfaces/**/*.ts"
  - "app/shared/http/**/*.ts"
  - "app/interfaces/**/*.ts"
---

# Consumo de endpoints con TanStack Query

Flujo de capas (una por archivo, siempre en este orden):

```
api/<dominio>.service.ts     axios puro: llama a /api/v1/... y devuelve el body
api/<dominio>.querys.ts      useQuery: queryKey + queryFn (sin lógica de UI)
api/<dominio>.mutations.ts   useMutation: mutationFn (sin lógica de UI)
hooks/useGetX.ts, useCreateX.ts  hook de la feature: estado, toasts, onSuccess
hooks/use<Feature>.ts        orquestador: compone los hooks que usa la página
pages/<Feature>Module.tsx    solo pinta lo que devuelve use<Feature>()
```

Reglas:

- El navegador **solo** habla con `/api/*` (BFF). Usa `SERVICE` (JSON) o `SERVICE_FORMDATA` (multipart) de `~/shared/http/axios`. Nunca `fetch` directo, nunca la URL del backend, nunca headers `Authorization`. `AUTHSERVICE*` son alias heredados de `SERVICE*`: no los uses en código nuevo.
- Los paths de endpoint empiezan con `/v1/...` (sin `/api`: ya es el `baseURL`) y se centralizan en una constante `<DOMINIO>_ENDPOINTS` en el service.
- Respuesta de éxito del backend NestJS: `IBaseApi<T>` = `{ data }` (`~/interfaces/baseApi.interface`). Listas paginadas: `IBaseApi<IPagination<T[]>>` (`{ results, pagination }`). El service devuelve el body completo; el hook de la feature desenvuelve `.data`.
- Si un endpoint **no** devuelve el envoltorio `{ data }`, tipa el body crudo (sin `IBaseApi`) y déjalo explicado en un comentario en la interface y en el service.
- Error tipado: `AxiosError<IApiErrorResponse>` (`~/interfaces/errors.interface`), forma `{ statusCode, message, error, path, requestId }`; `message` es arreglo en errores de validación. `CustomError` es un alias `@deprecated` que aún usa el código existente; en código nuevo usa `IApiErrorResponse`.
- **401**: no lo manejes en hooks. El interceptor de `axios.ts` ya manda a `/login` cuando el BFF responde 401 (sesión expirada y refresh fallido).
- **Toasts**: en el hook de la feature, con `notifyToast(mensaje, 'error' | 'warning' | 'success')` de `~/shared/utils/toast.utils`. Nunca en service/querys/mutations ni en la página.
- Opciones de query usadas en todo el repo: `retry: false` y `refetchOnWindowFocus: false`. El `QueryClient` de `root.tsx` no tiene defaults, así que ponlas en cada `useQuery`.
- Tras una mutation, refresca los datos llamando a `refetch` de los hooks afectados desde el `onSuccess` que arma el hook orquestador.
- Al cerrar sesión ya se hace `queryClient.clear()` (`CloseSessionModule`); no guardes datos del servidor en otro lado.
- Tipos de respuesta en `features/<feature>/interfaces/<dominio>.interface.ts`, con prefijo `I`. Tipos globales reutilizables, en `app/interfaces/`.

Plantillas con una feature ilustrativa `users` (no existe en el repo); reemplaza dominio, endpoint y tipos.

## 1. Service: `api/users.service.ts`

```ts
import type { IBaseApi, IPagination } from '~/interfaces/baseApi.interface'
import { SERVICE } from '~/shared/http/axios'
import type { ICreateUser, IUser } from '../interfaces/users.interface'

export const USERS_ENDPOINTS = {
  users: '/v1/users',
}

export const getUsers = async (
  page: number,
): Promise<IBaseApi<IPagination<IUser[]>>> => {
  const { data } = await SERVICE.get<IBaseApi<IPagination<IUser[]>>>(
    USERS_ENDPOINTS.users,
    { params: { page } },
  )
  return data
}

export const postUser = async (
  body: ICreateUser,
): Promise<IBaseApi<IUser>> => {
  const { data } = await SERVICE.post<IBaseApi<IUser>>(
    USERS_ENDPOINTS.users,
    body,
  )
  return data
}
```

Archivos: construye un `FormData` en el service y envíalo con `SERVICE_FORMDATA.post(...)`.

## 2. Query: `api/users.querys.ts`

```ts
import { useQuery } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import type { IBaseApi, IPagination } from '~/interfaces/baseApi.interface'
import type { IApiErrorResponse } from '~/interfaces/errors.interface'
import { getUsers } from './users.service'
import type { IUser } from '../interfaces/users.interface'

const cacheKeys = {
  getUsers: 'users-get-users',
}

export const useFetchUsers = ({ page }: { page: number }) => {
  return useQuery<
    IBaseApi<IPagination<IUser[]>>,
    AxiosError<IApiErrorResponse>
  >({
    queryKey: [cacheKeys.getUsers, page],
    queryFn: () => getUsers(page),
    retry: false,
    refetchOnWindowFocus: false,
  })
}
```

Query keys: objeto `cacheKeys` local al archivo, valores `'<dominio>-get-<recurso>'`, y la key es `[cacheKeys.x, ...parámetros]` (todo lo que cambie la respuesta va en la key). Sin parámetros: `queryFn: getX` directo.

## 3. Mutation: `api/users.mutations.ts`

```ts
import { useMutation } from '@tanstack/react-query'
import { postUser } from './users.service'

export const usePostUser = () => {
  return useMutation({
    mutationFn: postUser,
  })
}
```

## 4. Hooks de la feature

Query (`hooks/useGetUsers.ts`): exporta la interface del resultado y el hook por `default`.

```ts
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { IPagination } from '~/interfaces/baseApi.interface'
import { notifyToast } from '~/shared/utils/toast.utils'
import { useFetchUsers } from '../api/users.querys'
import type { IUser } from '../interfaces/users.interface'

export interface IUseGetUsers {
  data: IPagination<IUser[]> | null
  isLoading: boolean
  refetch: () => void
  onChangePage: (page: number) => void
  page: number
}

const useGetUsers = (): IUseGetUsers => {
  const [page, setPage] = useState(1)
  const [dataState, setDataState] = useState<IPagination<IUser[]> | null>(null)

  const { data, isFetching, isSuccess, isError, refetch } = useFetchUsers({
    page,
  })

  useEffect(() => {
    if (isFetching) return

    if (isError) {
      notifyToast('Error al obtener los datos', 'error')
      return
    }

    if (isSuccess) {
      setDataState(data?.data ?? null)
    }
  }, [isFetching, isError, isSuccess, data])

  const onChangePage = useCallback((newPage: number) => {
    setPage(newPage)
  }, [])

  const result = useMemo(() => {
    return {
      data: dataState,
      isLoading: isFetching,
      refetch,
      onChangePage,
      page,
    }
  }, [dataState, isFetching, refetch, onChangePage, page])

  return result
}

export default useGetUsers
```

Mutation (`hooks/useCreateUser.ts`): recibe `body` y `onSuccess` por props y expone `execute`. El nombre del hook de feature es distinto del de `*.mutations.ts` (verbo de negocio, p. ej. `useCreateUser` sobre `usePostUser`).

```ts
import { useCallback, useEffect, useMemo, useState } from 'react'
import { notifyToast } from '~/shared/utils/toast.utils'
import { usePostUser } from '../api/users.mutations'
import type { ICreateUser, IUser } from '../interfaces/users.interface'

export interface IUseCreateUser {
  data: IUser | null
  isLoading: boolean
  execute: () => void
}

const useCreateUser = ({
  body,
  onSuccess,
}: {
  body: ICreateUser
  onSuccess?: () => void
}): IUseCreateUser => {
  const [dataState, setDataState] = useState<IUser | null>(null)
  const {
    data,
    isPending: isLoading,
    isSuccess,
    isError,
    mutate,
  } = usePostUser()

  useEffect(() => {
    if (isLoading) return

    if (isError) {
      notifyToast('Error al ejecutar la operación', 'error')
      return
    }

    if (isSuccess) {
      setDataState(data?.data ?? null)
      notifyToast('Operación ejecutada correctamente', 'success')
      onSuccess?.()
    }
  }, [isLoading, isError, isSuccess, data])

  const execute = useCallback(() => {
    mutate(body)
  }, [mutate, body])

  const result = useMemo(() => {
    return {
      data: dataState,
      isLoading,
      execute,
    }
  }, [dataState, isLoading, execute])

  return result
}

export default useCreateUser
```

Notas del patrón actual:
- `isLoading` que expone el hook es `isFetching` (query) o `isPending` (mutation).
- Este patrón (estado local + `useEffect`) dispara los warnings conocidos `react-hooks/set-state-in-effect` y `exhaustive-deps` (`onSuccess` fuera de deps). Son warnings aceptados en `eslint.config.js`; no los conviertas en errores ni reescribas hooks existentes por eso.
- Si necesitas el mensaje del backend en el toast: `getApiErrorMessage(error?.response?.data)` de `~/interfaces/errors.interface` (junta los mensajes de validación, que llegan como arreglo).

Orquestador (`hooks/useUsers.ts`): compone y conecta refetch tras mutar.

```ts
import { useState } from 'react'
import useGetUsers from './useGetUsers'
import useCreateUser from './useCreateUser'
import type { ICreateUser } from '../interfaces/users.interface'

const useUsers = () => {
  const [form, setForm] = useState<ICreateUser>({ name: '', email: '' })

  const users = useGetUsers()
  const createUser = useCreateUser({ body: form, onSuccess: users.refetch })

  return { users, createUser, form, setForm }
}

export default useUsers
```

Columnas de tabla antd: hook aparte `hooks/useUsersColumns.tsx` que devuelve `TableProps<IUser>['columns']` dentro de `useMemo`.

## 5. Página: `pages/UsersModule.tsx`

```tsx
import { Button, Table } from 'antd'
import useUsers from '../hooks/useUsers'
import { useUsersColumns } from '../hooks/useUsersColumns'

const UsersModule = () => {
  const { users, createUser } = useUsers()
  const columns = useUsersColumns()

  return (
    <div className="p-6">
      <Button
        type="primary"
        loading={createUser.isLoading}
        onClick={createUser.execute}
      >
        Crear usuario
      </Button>
      <Table
        size="small"
        rowKey="id"
        loading={users.isLoading}
        dataSource={users.data?.results}
        columns={columns}
        pagination={{
          current: users.data?.pagination.currentPage,
          pageSize: users.data?.pagination.perPage,
          total: users.data?.pagination.totalItems,
          showSizeChanger: false,
          onChange: users.onChangePage,
        }}
      />
    </div>
  )
}

export default UsersModule
```

La página no importa nada de `api/` ni de axios: todo pasa por los hooks.

## ¿Query en el cliente o loader en el servidor?

- **Por defecto, TanStack Query** vía `/api/*`: la página se pinta de inmediato (con `loading`) y los datos llegan después, así un backend lento o en cold start no deja la pantalla en blanco (es la razón del enfoque híbrido que explica el README).
- **Loader/action** solo cuando el dato debe resolverse en el servidor antes de pintar (sesión, configuración de login, redirecciones) o es un formulario que muta la sesión. Ahí se usa `backendFetch(context, '/v1/...')` de `~/shared/auth/backend.server`, nunca axios. Ver `routing-and-auth.md`.
