import axios, { type AxiosInstance } from 'axios'

import { mapRoutes } from '../routes/routesMap'

/**
 * Todas las llamadas del navegador van a /api/*, que atiende la resource
 * route app/routes/api.$.ts (BFF). La cookie de sesión httpOnly viaja sola
 * (mismo origen) y el servidor agrega `Authorization: Bearer`; el JS del
 * cliente nunca ve ni maneja tokens.
 */
export const baseURL = '/api'

const createAxiosInstance = (contentType = 'application/json') => {
  return axios.create({
    baseURL,
    headers: {
      'Content-Type': `${contentType}; charset=utf-8`,
    },
  })
}

const SERVICE = createAxiosInstance()

const SERVICE_FORMDATA = createAxiosInstance('multipart/form-data')

/**
 * Se conservan los nombres AUTHSERVICE* por compatibilidad: ahora son las
 * mismas instancias, porque la autenticación la agrega el servidor.
 */
const AUTHSERVICE = SERVICE

const AUTHSERVICE_FORMDATA = SERVICE_FORMDATA

/**
 * 401 desde el BFF = la sesión expiró y el refresh falló (el servidor ya
 * borró la cookie). Se manda al login con navegación completa para que
 * se reinicie el estado en memoria.
 */
const redirectOnUnauthorized = (service: AxiosInstance) => {
  service.interceptors.response.use(
    (response) => response,
    (error) => {
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        typeof window !== 'undefined' &&
        window.location.pathname !== mapRoutes.login
      ) {
        window.location.assign(mapRoutes.login)
      }

      return Promise.reject(error)
    },
  )
}

;[SERVICE, SERVICE_FORMDATA].forEach(redirectOnUnauthorized)

export { SERVICE, AUTHSERVICE, AUTHSERVICE_FORMDATA, SERVICE_FORMDATA }
