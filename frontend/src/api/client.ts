import axios from 'axios'
const BASE = '/api'
export const api = axios.create({ baseURL: BASE, timeout: 30000 })
export interface Scenario {
  id: string; track: string; slug: string; title: string; description: string
  difficulty: 'beginner'|'intermediate'|'advanced'|'professional'
  duration_minutes: number; tags: string[]; objectives: string[]
}
export interface LabSession { session_id: string; scenario_id: string; status: string; services: Record<string,string> }
export interface EvalResult { passed: boolean; score: number; passed_count: number; total_checks: number; results: Array<{check:string;passed:boolean;message:string}> }
export const scenarioApi = {
  list: (track?: string) => api.get<{scenarios: Scenario[]}>('/scenarios', { params: { track } }),
  get:  (track: string, slug: string) => api.get<any>(`/scenarios/${track}/${slug}`),
}
export const labApi = {
  start:  (scenario_id: string, user_id = 'anonymous') => api.post<LabSession>('/labs/start', { scenario_id, user_id }),
  stop:   (session_id: string) => api.delete(`/labs/${session_id}`),
  reset:  (session_id: string) => api.post(`/labs/${session_id}/reset`),
  status: (session_id: string) => api.get<{session_id:string;services:Record<string,string>}>(`/labs/${session_id}/status`),
  logs:   (session_id: string, service: string, tail = 100) => api.get<{service:string;logs:string}>(`/labs/${session_id}/logs/${service}`, { params: { tail } }),
}
export const evalApi = { check: (session_id: string) => api.post<EvalResult>(`/eval/${session_id}/check`) }
