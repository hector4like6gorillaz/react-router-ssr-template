/**
 * Respuesta de éxito del backend NestJS: todo va envuelto en `{ data }`
 * (interceptor global del backend). Contrato completo en el README del backend.
 */
export interface IBaseApi<T> {
  data: T
}

export interface ISelectPicker {
  label: string
  value: string
}

export interface IPagination<T> {
  results: T
  pagination: {
    perPage: number
    currentPage: number
    totalPages: number
    totalItems: number
    nextPage: null | string
    prevPage: null | string
  }
}
