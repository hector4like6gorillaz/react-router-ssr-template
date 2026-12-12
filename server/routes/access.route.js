import express from 'express'
import { canViewLogs } from '../services/access.service.js'

const router = express.Router()

router.get('/access', (req, res) => {
  const email = req.query.email

  if (!email || typeof email !== 'string') {
    return res.json({
      canViewLogs: false,
    })
  }

  return res.json({
    canViewLogs: canViewLogs(email),
  })
})

export default router
