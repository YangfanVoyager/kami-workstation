import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../db.js'
import { generateToken, authMiddleware, AuthRequest } from '../auth.js'

const router = Router()

const registerSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(6).max(100),
  role: z.enum(['admin', 'operator', 'viewer']).optional(),
})

const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
})

router.post('/auth/register', async (req, res) => {
  try {
    const { username, password, role } = registerSchema.parse(req.body)

    const existing = await pool.query('SELECT id FROM users WHERE username = $1', [username])
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: '用户名已存在' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const userRole = role || 'operator'

    const result = await pool.query(
      `INSERT INTO users (username, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, username, role, created_at`,
      [username, passwordHash, userRole],
    )

    const user = result.rows[0]
    const token = generateToken({ id: user.id, username: user.username, role: user.role })

    res.status(201).json({
      message: '注册成功',
      user: { id: user.id, username: user.username, role: user.role },
      token,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues[0].message })
    }
    console.error('Register error:', error)
    res.status(500).json({ error: '注册失败' })
  }
})

router.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = loginSchema.parse(req.body)

    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username])
    if (result.rows.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }

    const user = result.rows[0]
    const validPassword = await bcrypt.compare(password, user.password_hash)

    if (!validPassword) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }

    const token = generateToken({ id: user.id, username: user.username, role: user.role })

    res.json({
      message: '登录成功',
      user: { id: user.id, username: user.username, role: user.role },
      token,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues[0].message })
    }
    console.error('Login error:', error)
    res.status(500).json({ error: '登录失败' })
  }
})

router.get('/auth/me', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, role, created_at FROM users WHERE id = $1',
      [req.user!.id],
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: '用户不存在' })
    }

    res.json({ user: result.rows[0] })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ error: '获取用户信息失败' })
  }
})

router.get('/auth/users', authMiddleware(['admin']), async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, role, created_at FROM users ORDER BY created_at DESC',
    )
    res.json({ users: result.rows })
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({ error: '获取用户列表失败' })
  }
})

router.put('/auth/users/:id/role', authMiddleware(['admin']), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { role } = z.object({ role: z.enum(['admin', 'operator', 'viewer']) }).parse(req.body)

    if (id === req.user!.id && role !== 'admin') {
      return res.status(400).json({ error: '不能撤销自己的管理员权限' })
    }

    await pool.query('UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2', [role, id])

    res.json({ message: '角色更新成功' })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues[0].message })
    }
    console.error('Update role error:', error)
    res.status(500).json({ error: '更新角色失败' })
  }
})

router.delete('/auth/users/:id', authMiddleware(['admin']), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params

    if (id === req.user!.id) {
      return res.status(400).json({ error: '不能删除自己' })
    }

    await pool.query('DELETE FROM users WHERE id = $1', [id])

    res.json({ message: '删除成功' })
  } catch (error) {
    console.error('Delete user error:', error)
    res.status(500).json({ error: '删除用户失败' })
  }
})

export default router
