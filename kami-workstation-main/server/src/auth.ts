import { Request, Response, NextFunction } from 'express'
import jwt, { SignOptions } from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'kami-secret-key-change-in-production'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

export interface UserPayload {
  id: string
  username: string
  role: 'admin' | 'operator' | 'viewer'
}

export interface AuthRequest extends Request {
  user?: UserPayload
}

export function generateToken(user: UserPayload): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' } as SignOptions)
}

export function verifyToken(token: string): UserPayload {
  return jwt.verify(token, JWT_SECRET) as UserPayload
}

export function authMiddleware(requiredRoles?: Array<'admin' | 'operator' | 'viewer'>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: '未登录或登录已过期' })
    }

    const token = authHeader.substring(7)

    try {
      const user = verifyToken(token)

      if (requiredRoles && !requiredRoles.includes(user.role)) {
        return res.status(403).json({ error: '权限不足' })
      }

      req.user = user
      next()
    } catch {
      return res.status(401).json({ error: 'Token无效或已过期' })
    }
  }
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    try {
      req.user = verifyToken(token)
    } catch {
      // ignore invalid token for optional auth
    }
  }

  next()
}

export function isAdmin(req: AuthRequest): boolean {
  return req.user?.role === 'admin'
}

export function canEdit(req: AuthRequest): boolean {
  return req.user?.role === 'admin' || req.user?.role === 'operator'
}
