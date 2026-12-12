import { toast } from 'react-toastify'

export const notifyToast = (
  message: string,
  type: 'error' | 'warning' | 'success',
) => toast[type](message)
