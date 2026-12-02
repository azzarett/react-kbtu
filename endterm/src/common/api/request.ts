const apiBase = 'https://api.artic.edu/api/v1/'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`Museum API request failed (HTTP ${status})`)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function request(
  path: string,
  params: Record<string, string>,
  signal: AbortSignal,
): Promise<unknown> {
  const url = new URL(path, apiBase)
  url.search = new URLSearchParams(params).toString()
  const response = await fetch(url, {
    signal,
    credentials: 'omit',
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) throw new ApiError(response.status)

  return response.json()
}
