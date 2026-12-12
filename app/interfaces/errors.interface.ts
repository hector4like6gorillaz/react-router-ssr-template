/**
 * Cuerpo de error del backend NestJS (filtro global de excepciones).
 *
 *   { "statusCode": 400, "message": ["email must be an email"],
 *     "error": "Bad Request", "path": "/v1/...", "requestId": "..." }
 *
 * `message` es un arreglo en errores de validación (ValidationPipe) y texto en
 * los demás. Axios rechaza las respuestas no 2xx, así que esto vive en
 * `AxiosError<IApiErrorResponse>.response.data`. El BFF responde con la misma
 * forma cuando la sesión no es válida (401).
 */
export interface IApiErrorResponse {
  statusCode: number
  message: string | string[]
  error?: string
  path?: string
  requestId?: string
}

/** Mensaje legible para un toast, sea texto o arreglo de validación. */
export const getApiErrorMessage = (
  body: IApiErrorResponse | undefined,
  fallback = 'Ocurrió un error',
): string => {
  if (!body) return fallback
  return Array.isArray(body.message)
    ? body.message.join(', ')
    : body.message || fallback
}

/**
 * @deprecated Alias para imports existentes. Usa {@link IApiErrorResponse}.
 */
export type CustomError = IApiErrorResponse
