/**
 * ============================================================
 * PROXY BFF: /api/* → API_BASE_URL/*
 * ============================================================
 *
 * Resource route (sin UI) que reemplaza al proxy de Vite (dev) y
 * a http-proxy-middleware (prod). El navegador llama a /api/...
 * con su cookie de sesión; aquí se reenvía al backend agregando
 * `Authorization: Bearer` desde la cookie httpOnly, con refresh
 * automático en 401 (ver backendFetch). El token nunca llega al JS
 * del cliente y la URL real del backend tampoco.
 *
 * Al ser una ruta de React Router, comparte exactamente la misma
 * sesión/middleware en `react-router dev` y en server/server.js.
 * ============================================================
 */

import type { Route } from './+types/api.$'
import { backendFetch } from '~/shared/auth/backend.server'

// Headers del navegador que se reenvían al backend (lista blanca:
// nunca se reenvía la Cookie de sesión).
const FORWARD_REQUEST_HEADERS = [
  'accept',
  'accept-language',
  'content-type',
  'if-none-match',
  'if-modified-since',
]

// Headers hop-by-hop o que fetch ya resolvió (descompresión).
const STRIP_RESPONSE_HEADERS = [
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
  'set-cookie',
]

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Las resource routes no tienen la verificación CSRF de origen que
 * React Router aplica a las actions de UI, así que se replica aquí
 * para métodos que modifican estado.
 */
const isSameOriginRequest = (request: Request) => {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite) return fetchSite === 'same-origin' || fetchSite === 'none'

  const origin = request.headers.get('origin')
  if (!origin) return true // clientes no navegador (curl, server-to-server)

  return origin === new URL(request.url).origin
}

const proxy = async ({ request, params, context }: Route.ActionArgs) => {
  if (!SAFE_METHODS.has(request.method) && !isSameOriginRequest(request)) {
    return Response.json(
      {
        statusCode: 403,
        message: 'Origen no permitido',
        error: 'Forbidden',
      },
      { status: 403 },
    )
  }

  const url = new URL(request.url)
  const path = `/${params['*'] ?? ''}${url.search}`

  const headers = new Headers()
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  // Se bufferiza el body para poder reenviarlo si hay que reintentar tras
  // un refresh. Para cargas muy grandes conviene subir directo a storage
  // (URL firmada) en lugar de pasar por el BFF.
  const body = SAFE_METHODS.has(request.method)
    ? undefined
    : await request.arrayBuffer()

  const upstream = await backendFetch(context, path, {
    method: request.method,
    headers,
    body,
    signal: request.signal,
    // Los endpoints públicos del backend también pasan por aquí.
    auth: 'optional',
    onUnauthorized: 'return',
  })

  const responseHeaders = new Headers(upstream.headers)
  for (const name of STRIP_RESPONSE_HEADERS) responseHeaders.delete(name)
  responseHeaders.set('Cache-Control', 'no-store')

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  })
}

export const loader = (args: Route.LoaderArgs) => proxy(args)

export const action = (args: Route.ActionArgs) => proxy(args)
