/**
 * Mirrors the backend `WorkerJobResponse` (app/modules/pubsub/schemas.py),
 * returned (wrapped in StandardResponse) by GET /api/v1/pubsub/jobs.
 *
 * Notes:
 * - Datetimes arrive as ISO strings over JSON (axios does not revive Date).
 * - folder_id / payload / result / error / processed_at are nullable in the
 *   backend contract (a job row exists in "processing" state before results).
 * - `payload` is the original event published by the backend
 *   (FilesUploadedMessage / ExampleMessage): { folder_id, files }.
 */
export interface IJobWorkedExample {
  id: string
  job_type: string
  folder_id: string | null
  status: string
  payload: Payload | null
  result: Result[] | null
  error: string | null
  created_at: string
  processed_at: string | null
}

export interface Payload {
  files: string[]
  folder_id: string
}

export interface Result {
  file: string
  exists: boolean
  error?: string
}
