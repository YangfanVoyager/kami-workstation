import { pool } from './db.js'
import { AuthRequest } from './auth.js'

export type ActionType =
  | 'login'
  | 'logout'
  | 'register'
  | 'import'
  | 'sell'
  | 'restore'
  | 'delete'
  | 'update_role'
  | 'create_supplier'
  | 'update_supplier'
  | 'delete_supplier'
  | 'update_alert_settings'

interface LogEntry {
  user_id: string
  username: string
  action: ActionType
  target_type: string
  target_id?: string
  details?: Record<string, unknown>
  ip_address?: string
}

export async function logOperation(entry: LogEntry): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO operation_logs (user_id, username, action, target_type, target_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        entry.user_id,
        entry.username,
        entry.action,
        entry.target_type,
        entry.target_id || null,
        entry.details ? JSON.stringify(entry.details) : null,
        entry.ip_address || null,
      ],
    )
  } catch (error) {
    console.error('Failed to log operation:', error)
  }
}

export function getClientIp(req: AuthRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim()
  }
  return req.socket.remoteAddress || 'unknown'
}

export function createLogMiddleware(
  action: ActionType,
  targetType: string,
  getDetails?: (req: AuthRequest) => Record<string, unknown> | string | undefined,
) {
  return async (req: AuthRequest, res: Response, next: Function) => {
    const originalJson = res.json.bind(res)

    res.json = function (body: unknown) {
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        let details: Record<string, unknown> | undefined

        if (getDetails) {
          const result = getDetails(req)
          if (typeof result === 'string') {
            details = { message: result }
          } else {
            details = result
          }
        }

        logOperation({
          user_id: req.user.id,
          username: req.user.username,
          action,
          target_type: targetType,
          details,
          ip_address: getClientIp(req),
        })
      }

      return originalJson(body)
    }

    next()
  }
}

import { Response } from 'express'
