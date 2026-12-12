import express from 'express'
import { clientBuildPath, assetsBuildPath } from '../config/paths.js'

const staticMiddleware = (app) => {
  console.log('📂 Ruta Assets Física:', assetsBuildPath)

  app.use(
    '/assets',
    express.static(assetsBuildPath, {
      immutable: true,
      maxAge: '1y',
      fallthrough: false,
    }),
  )

  app.use(
    express.static(clientBuildPath, {
      maxAge: '1h',
    }),
  )
}

export default staticMiddleware
