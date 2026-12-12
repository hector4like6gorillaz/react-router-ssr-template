/**
 * Shape of a backend error response body.
 *
 * The backend normalizes every error through its exception handlers into the
 * same `StandardResponse` envelope (app/shared/handlers/exceptions_handlers.py):
 *
 *   { "code": 422, "success": false, "message": "...", "data": ... }
 *
 * Axios rejects non-2xx responses, so this is what lives on
 * `AxiosError<IApiErrorResponse>.response.data`.
 */
export interface IApiErrorResponse {
  code: number
  success: false
  message: string
  data?: unknown
}

/**
 * @deprecated Kept as an alias for existing imports. The real backend error
 * body is {@link IApiErrorResponse}, not `{ error, statusCode }`.
 */
export type CustomError = IApiErrorResponse
