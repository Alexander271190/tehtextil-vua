import type { User } from './index'

declare global {
  namespace Express {
    interface Request {
      user?: User
      permissions?: Set<string>
      impersonatedBy?: number
      impersonatedByName?: string
    }
  }
}

export {}
