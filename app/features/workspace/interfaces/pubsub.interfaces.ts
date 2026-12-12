export interface ICreateTopicsSubscriptions {
  topic: {
    created: boolean
    topic_id: string
  }
  subscription: {
    created: boolean
    subscription_id: string
  }
}

/**
 * Response of POST /api/v1/files/upload.
 *
 * ⚠️ This endpoint returns a RAW object, NOT the `StandardResponse` envelope
 * (see backend app/modules/files/controller.py — no response_model, the service
 * dict is returned as-is). So it is not wrapped in `IBaseApi<T>`.
 */
export interface IFileUploadResponse {
  success: boolean
  folder_id: string
  files: string[]
  db_record_id: string
}
