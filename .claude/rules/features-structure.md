---
paths:
  - 'app/features/**/*.{ts,tsx}'
  - 'app/routes.ts'
  - 'app/routes/**/*.tsx'
---

# Estructura de una feature

Una feature es un dominio de negocio en `app/features/<feature>/` (carpeta en minúsculas, kebab-case si son varias palabras: `close-session`). Solo crea las subcarpetas que uses:

```
app/features/users/
  api/
    users.service.ts        funciones axios + USERS_ENDPOINTS
    users.querys.ts         useFetchX (useQuery) + cacheKeys
    users.mutations.ts      usePostX (useMutation)
  hooks/
    useUsers.ts             orquestador que consume la página
    useGetUsers.ts          hook de query (estado + toasts)
    useCreateUser.ts        hook de mutation (execute + onSuccess)
    useUsersColumns.tsx     columnas de antd Table (useMemo)
  components/
    UsersFilters.tsx        piezas de UI propias de la feature
  interfaces/
    users.interface.ts      IUser, ICreateUser...
  pages/
    UsersModule.tsx         página (default export)
```

## Convenciones de nombres (las que usa el repo)

| Qué             | Nombre                                                    | Export                                             |
| --------------- | --------------------------------------------------------- | -------------------------------------------------- |
| Página          | `pages/<Feature>Module.tsx` (`LoginModule`, `HomeModule`) | `default`                                          |
| Componente      | `components/PascalCase.tsx`                               | `default`                                          |
| Hook de feature | `hooks/useXxx.ts` (`.tsx` si devuelve JSX)                | `default` + `export interface IUseXxx`             |
| Service         | `api/<dominio>.service.ts`                                | nombrados (`getX`, `postX`, `<DOMINIO>_ENDPOINTS`) |
| Queries         | `api/<dominio>.querys.ts` (así, con "querys")             | nombrados (`useFetchX`)                            |
| Mutations       | `api/<dominio>.mutations.ts`                              | nombrados (`usePostX`)                             |
| Interfaces      | `interfaces/<dominio>.interface.ts`, prefijo `I`          | nombrados                                          |

- Código de servidor de la feature: `api/<dominio>.server.ts` (solo lo importan módulos de ruta). Código solo de navegador que no deba ejecutarse en SSR: `*.client.ts`.
- Tipos que usan varias features (respuestas base, paginación, errores) van en `app/interfaces/`; lo reutilizable sin dominio, en `app/shared/` (`components/`, `hooks/`, `utils/`).
- Imports: `~/` para todo lo que esté fuera de la feature; relativos (`../api/users.querys`) dentro de ella.
- Una feature no importa archivos internos de otra feature; si algo se comparte, súbelo a `shared/` o `interfaces/`. (Excepción existente: `IUserInfo` vive en `features/splash/splash.interfaces.ts` y lo usan store y auth.)

## Paso a paso: feature nueva con página

1. **Interfaces**: `interfaces/users.interface.ts` con el shape de `data` (lo que va dentro de `IBaseApi<T>`).
2. **API**: service → querys → mutations, siguiendo `api-tanstack-query.md`.
3. **Hooks**: `useGetX` / `useCreateX` y el orquestador `use<Feature>`.
4. **Página**: `pages/<Feature>Module.tsx` que solo consume `use<Feature>()`.
5. **Ruta**: módulo delgado en `app/routes/<feature>.tsx`:

   ```tsx
   import UsersModule from '~/features/users/pages/UsersModule'

   export function meta() {
     return [
       { title: 'Usuarios' },
       { name: 'Users module', content: 'Administración de usuarios' },
     ]
   }

   export default function Users() {
     return <UsersModule />
   }
   ```

6. **Registro**: path en `mapRoutes`, archivo en `routeFiles` y `route(...)` en `app/routes.ts` dentro de la rama privada o pública que corresponda; entrada en el menú lateral si aplica (ver `routing-and-auth.md`).
7. Verifica: `npm run typecheck && npm run lint`.

## No tomar como modelo

- `app/features/workspace/`: código heredado de otro proyecto (endpoints que el backend actual no tiene). Ni sus endpoints ni sus textos aplican.
- `app/features/home/api/home.server.ts` (`getPokemons`) y `home.client.ts` (vacío): ejemplos sin uso; el `home.server.ts` usa `fetch` a una API pública, no `backendFetch`.
- `features/dashboard`: solo una página estática de ejemplo, sin `api/` ni `hooks/`.
