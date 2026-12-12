const normalizeEmail = (email) => {
  return email?.toLowerCase().trim() || ''
}

const getAllowedEmails = () => {
  try {
    const value = process.env.ALLOWED_EMAILS || '[]'

    const parsed = JSON.parse(value)

    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error('❌ ALLOWED_EMAILS tiene un formato inválido')

    return []
  }
}

const canViewLogs = (email) => {
  const normalizedEmail = normalizeEmail(email)

  if (!normalizedEmail) {
    return false
  }

  const allowedEmails = getAllowedEmails()

  return allowedEmails.some(
    (allowedEmail) => normalizeEmail(allowedEmail) === normalizedEmail,
  )
}

export { canViewLogs }
