import axios from 'axios'

const configuredUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
const normalizedUrl = configuredUrl.replace(/\/+$/, '')
const baseURL = normalizedUrl.endsWith('/api/v1')
  ? normalizedUrl
  : `${normalizedUrl}/api/v1`

const api = axios.create({ baseURL, timeout: 30_000 })

export default api
