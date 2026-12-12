import type { IBaseApi, IPagination } from '~/interfaces/baseApi.interface'
import { SERVICE, SERVICE_FORMDATA } from '~/shared/http/axios'
import type {
  ICreateTopicsSubscriptions,
  IFileUploadResponse,
} from '../interfaces/pubsub.interfaces'
import type { IJobWorkedExample } from '../interfaces/jobs.interface'

export const PUBSUB_ENDPOINTS = {
  topics: '/v1/pubsub/topics',
  subscriptions: '/v1/pubsub/subscriptions',
  jobs: '/v1/pubsub/jobs',
  setup: '/v1/pubsub/setup-dev',
  files: '/v1/files/upload',
}

export const getHellowWorld = async (): Promise<
  IBaseApi<{
    message: string
  }>
> => {
  const { data } = await SERVICE.get(`/v1/hellow/`)
  return data
}

//servicios de get pubsub
// Backend list_topics / list_subscriptions return List[str] (full resource
// paths) wrapped in StandardResponse.
export const getTopics = async (): Promise<IBaseApi<string[]>> => {
  const { data } = await SERVICE.get<IBaseApi<string[]>>(PUBSUB_ENDPOINTS.topics)
  return data
}

export const getSubscriptions = async (): Promise<IBaseApi<string[]>> => {
  const { data } = await SERVICE.get<IBaseApi<string[]>>(
    PUBSUB_ENDPOINTS.subscriptions,
  )
  return data
}

export const getJobs = async (
  page: number,
): Promise<IBaseApi<IPagination<IJobWorkedExample[]>>> => {
  const { data } = await SERVICE.get(PUBSUB_ENDPOINTS.jobs, {
    params: { page },
  })
  return data
}

//servicios post pubsub

export const postSetup = async (): Promise<
  IBaseApi<ICreateTopicsSubscriptions[]>
> => {
  const { data } = await SERVICE.post(PUBSUB_ENDPOINTS.setup)
  return data
}

export const postFiles = async (
  body: File[],
): Promise<IFileUploadResponse> => {
  const formData = new FormData()

  body.forEach((file) => {
    formData.append('files', file)
  })

  // NOTE: /files/upload returns a raw object, not the StandardResponse envelope.
  const { data } = await SERVICE_FORMDATA.post<IFileUploadResponse>(
    PUBSUB_ENDPOINTS.files,
    formData,
  )

  return data
}
