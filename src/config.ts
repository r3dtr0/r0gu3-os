export interface R0GU3Config {
  requireAuth: boolean
  username: string
  passwordHash?: string
  salt?: string
  iterations?: number
  installedAt?: string
}

declare global {
  interface Window {
    R0GU3_CONFIG?: R0GU3Config
    __R0GU3_GPU__?: string
  }
}

export {}
