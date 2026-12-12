export interface IBaseApi<T> {
  code: number
  data: T
  message: string
  success: boolean
}

export interface IBaseApiGoogle<T> extends IBaseApi<T> {
  errorCode: string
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
