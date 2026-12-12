export const getEnv = (key: keyof Window['ENV']) => {
  if (typeof window !== 'undefined' && window.ENV) {
    return window.ENV[key]
  }
  return null
}
