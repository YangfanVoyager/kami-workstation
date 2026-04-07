const API_BASE = import.meta.env.VITE_API_URL || 'http://42.193.251.111'

export interface AuthUser {
  id: string
  username: string
  role: 'admin' | 'operator' | 'viewer'
}

interface LoginResponse {
  message: string
  user: AuthUser
  token: string
}

interface ApiResponse<T> {
  data?: T
  error?: string
}

let authToken: string | null = localStorage.getItem('kami_token')

export function setAuthToken(token: string | null) {
  authToken = token
  if (token) {
    localStorage.setItem('kami_token', token)
  } else {
    localStorage.removeItem('kami_token')
  }
}

export function getAuthToken(): string | null {
  return authToken
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    headers,
    ...options,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }

  return response.json()
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export async function register(
  username: string,
  password: string,
  role?: 'admin' | 'operator' | 'viewer',
): Promise<LoginResponse> {
  return request<LoginResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, role }),
  })
}

export async function getCurrentUser(): Promise<{ user: AuthUser }> {
  return request<{ user: AuthUser }>('/api/auth/me')
}

export async function getUsers(): Promise<{ users: AuthUser[] }> {
  return request<{ users: AuthUser[] }>('/api/auth/users')
}

export async function updateUserRole(
  userId: string,
  role: 'admin' | 'operator' | 'viewer',
): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/auth/users/${userId}/role`, {
    method: 'PUT',
    body: JSON.stringify({ role }),
  })
}

export async function deleteUser(userId: string): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/auth/users/${userId}`, {
    method: 'DELETE',
  })
}

export interface KamiRecord {
  id: string
  code: string
  type: string
  status: 0 | 1
  cost: number
  price: number | null
  created_at: string
  sold_at: string | null
}

export interface DirectSaleRecord {
  code: string
  type: string
  cost: number
  price: number
  sold_at: string
  note?: string
}

export async function fetchAllKami(): Promise<KamiRecord[]> {
  return request<KamiRecord[]>('/api/kami')
}

export async function importKamiBatch(
  codes: string[],
  type: string,
  cost: number,
  price: number,
): Promise<number> {
  const result = await request<{ success: boolean; count: number }>('/api/kami/import', {
    method: 'POST',
    body: JSON.stringify({ codes, type, cost, price }),
  })
  return result.count
}

export async function sellKamiBatch(ids: string[], price: number): Promise<void> {
  await request('/api/kami/sell', {
    method: 'POST',
    body: JSON.stringify({ ids, price }),
  })
}

export async function restoreKamiToStock(id: string): Promise<void> {
  await request('/api/kami/restore', {
    method: 'POST',
    body: JSON.stringify({ id }),
  })
}

export async function deleteKami(id: string): Promise<void> {
  await request(`/api/kami/${id}`, {
    method: 'DELETE',
  })
}

export async function addDirectSale(record: DirectSaleRecord): Promise<void> {
  await request('/api/kami/direct-sale', {
    method: 'POST',
    body: JSON.stringify(record),
  })
}

// 报表接口
export interface ProfitSummary {
  total_sold: string
  total_cost: string
  total_revenue: string
  total_profit: string
  profit_rate: string
}

export interface DailyProfit {
  date: string
  count: string
  cost: string
  revenue: string
  profit: string
}

export interface TypeProfit {
  type: string
  count: string
  cost: string
  revenue: string
  profit: string
  profit_rate: string
}

export interface ProfitReport {
  summary: ProfitSummary
  daily: DailyProfit[]
  lastMonthDaily: DailyProfit[]
  byType: TypeProfit[]
  inventory: {
    totalCount: number
    totalCost: number
    byType: Array<{
      stock_count: string
      stock_cost: string
      type: string
      type_count: string
    }>
  }
}

export async function getProfitReport(range: string | number = 30): Promise<ProfitReport> {
  return request<ProfitReport>(`/api/reports/profit?range=${range}`)
}

export interface MonthlyComparison {
  current: {
    count: string
    profit: string
    revenue: string
  }
  last: {
    count: string
    profit: string
    revenue: string
  }
}

export async function getMonthlyComparison(): Promise<MonthlyComparison> {
  return request<MonthlyComparison>('/api/reports/monthly-comparison')
}

export interface GameAccount {
  id: string
  role_name: string
  account: string
  password: string
  source: string
  phone: string
  faction: string
  attribute: string
  power: number
  group_no: string
  cost: number
  unlock_date: string
  record_date: string
  status: string
  borrower: string
  borrow_date: string
  poison_resistance: number
  hp: number
  region: string
  server: string
  role_number: number
  super_password: string
  created_at: string
  updated_at: string
}

export interface AccountStats {
  total: string
  stock: string
  borrowed: string
  sold: string
  returned: string
  total_cost: string
  ice_count: string
  dark_count: string
  fire_count: string
  poison_count: string
  bySource: Array<{ source: string; count: string }>
}

export async function fetchAccounts(params?: {
  source?: string
  faction?: string
  status?: string
  search?: string
}): Promise<GameAccount[]> {
  const query = new URLSearchParams()
  if (params?.source) query.set('source', params.source)
  if (params?.faction) query.set('faction', params.faction)
  if (params?.status) query.set('status', params.status)
  if (params?.search) query.set('search', params.search)
  return request<GameAccount[]>(`/api/accounts?${query.toString()}`)
}

export async function fetchAccountStats(): Promise<AccountStats> {
  return request<AccountStats>('/api/accounts/stats')
}

export async function createAccount(data: Partial<GameAccount>): Promise<GameAccount> {
  return request<GameAccount>('/api/accounts', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateAccount(id: string, data: Partial<GameAccount>): Promise<GameAccount> {
  return request<GameAccount>(`/api/accounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteAccount(id: string): Promise<void> {
  await request(`/api/accounts/${id}`, { method: 'DELETE' })
}

export async function borrowAccount(id: string, borrower: string): Promise<GameAccount> {
  return request<GameAccount>(`/api/accounts/borrow/${id}`, {
    method: 'POST',
    body: JSON.stringify({ borrower }),
  })
}

export async function returnAccount(id: string): Promise<GameAccount> {
  return request<GameAccount>(`/api/accounts/return/${id}`, {
    method: 'POST',
  })
}

export async function resetAccount(id: string): Promise<GameAccount> {
  return request<GameAccount>(`/api/accounts/reset/${id}`, {
    method: 'POST',
  })
}

export interface GroupStat {
  group_no: string
  count: number
  accounts: AccountItem[]
}

export interface AccountItem {
  id?: string
  role_name?: string
  account?: string
  password?: string
  source?: string
  phone?: string
  faction?: string
  attribute?: string
  power?: number
  group_no?: string
  position?: number
  cost?: number
  unlock_date?: string
  record_date?: string
  status?: string
  borrower?: string
  borrow_date?: string
  poison_resistance?: number
  hp?: number
  region?: string
  server?: string
  role_number?: number
  super_password?: string
}

export async function fetchGroupStats(): Promise<GroupStat[]> {
  return request<GroupStat[]>('/api/accounts/group-stats')
}

export async function updatePositions(
  positions: Array<{ id: string; position: number }>,
  groupNo?: string,
): Promise<void> {
  await request('/api/accounts/update-positions', {
    method: 'POST',
    body: JSON.stringify({ positions, groupNo }),
  })
}

export async function fetchUnlockQueue(): Promise<GameAccount[]> {
  return request<GameAccount[]>('/api/accounts/unlock-queue')
}
