import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import counterReducer from './reducers/counterSlice'
import navigationReducer from './reducers/navigationSlice'
import userReducer from './reducers/userSlice'
import { withRehydrate } from './persistence'

/**
 * Estado de cliente/UI en memoria (nada se persiste en el navegador).
 *
 * - `user`: snapshot del usuario de la sesión, hidratado desde el loader
 *   raíz (app/root.tsx). NUNCA contiene tokens.
 * - `navigation`, `counter`: estado de UI.
 *
 * Los datos del servidor (listas, detalle, etc.) van en TanStack Query,
 * no aquí.
 *
 * Persistencia: opt-in por lista blanca en ./persist.config.ts
 * (vacía por defecto → nada se guarda en el navegador).
 */
const rootReducer = combineReducers({
  counter: counterReducer,
  navigation: navigationReducer,
  user: userReducer,
})

export type RootState = ReturnType<typeof rootReducer>

/**
 * Se crea un store por petición SSR / por app en el navegador: un store
 * singleton a nivel de módulo se compartiría entre peticiones en el
 * servidor y podría filtrar el usuario de una sesión a otra.
 */
export const makeStore = (preloadedState?: Partial<RootState>) =>
  configureStore({
    reducer: withRehydrate(rootReducer),
    preloadedState,
  })

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
