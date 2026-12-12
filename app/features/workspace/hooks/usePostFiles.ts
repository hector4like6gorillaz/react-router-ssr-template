import { useCallback, useEffect, useMemo, useState } from 'react'
import { notifyToast } from '~/shared/utils/toast.utils'
import { usePostFilesExample } from '../api/pubsub.mutations'
import type { IFileUploadResponse } from '../interfaces/pubsub.interfaces'

export interface IUsePostFiles {
  data: IFileUploadResponse | null
  isLoading: boolean
  execute: () => void
}

const usePostFiles = ({
  body,
  onSuccess,
}: {
  body: File[]
  onSuccess?: () => void
}): IUsePostFiles => {
  const [dataState, setDataState] = useState<null | IFileUploadResponse>(null)

  const {
    data,
    isPending: isLoading,
    isSuccess,
    isError,
    mutate,
  } = usePostFilesExample()

  useEffect(() => {
    if (isLoading) return

    if (isError) {
      notifyToast('Error al ejecutar la operación', 'error')
      return
    }

    if (isSuccess) {
      // /files/upload returns the raw object (no StandardResponse wrapper).
      setDataState(data ?? null)
      notifyToast('Operación ejecutada correctamente', 'success')
      onSuccess?.()
    }
  }, [isLoading, isError, isSuccess, data])

  const execute = useCallback(() => {
    mutate(body)
  }, [mutate, body])

  const result = useMemo(() => {
    return {
      data: dataState,
      isLoading,
      execute,
    }
  }, [dataState, isLoading, execute])

  return result
}

export default usePostFiles
