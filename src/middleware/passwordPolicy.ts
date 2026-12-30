import * as db from '../db'

export interface PasswordPolicy {
  minLength: number
  maxLength: number
  requireLower: boolean
  requireUpper: boolean
  requireDigit: boolean
  requireSpecial: boolean
  forbidSpaces: boolean
}

const DEFAULT_POLICY: PasswordPolicy = {
  minLength: 8,
  maxLength: 64,
  requireLower: true,
  requireUpper: true,
  requireDigit: true,
  requireSpecial: true,
  forbidSpaces: true,
}

let cache: { policy: PasswordPolicy; expires: number } | null = null
const CACHE_TTL_MS = 60_000

export function invalidatePasswordPolicyCache(): void {
  cache = null
}

function toInt(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback
}
function toBool(v: unknown, fallback: boolean): boolean {
  if (v === undefined || v === null || v === '') return fallback
  return v === true || v === 'true' || v === '1' || v === 1
}

export async function getPasswordPolicy(): Promise<PasswordPolicy> {
  if (cache && cache.expires > Date.now()) return cache.policy
  const policy: PasswordPolicy = { ...DEFAULT_POLICY }
  try {
    const rows = await db.queryRows<{ setting_value: string | null }>(
      'SELECT setting_value FROM settings WHERE setting_key=?',
      ['tech']
    )
    if (rows[0]?.setting_value) {
      const tech = JSON.parse(rows[0].setting_value) as Record<string, unknown>
      policy.minLength = toInt(tech.passwordMinLength, DEFAULT_POLICY.minLength)
      policy.maxLength = toInt(tech.passwordMaxLength, DEFAULT_POLICY.maxLength)
      policy.requireLower = toBool(tech.passwordRequireLower, DEFAULT_POLICY.requireLower)
      policy.requireUpper = toBool(tech.passwordRequireUpper, DEFAULT_POLICY.requireUpper)
      policy.requireDigit = toBool(tech.passwordRequireDigit, DEFAULT_POLICY.requireDigit)
      policy.requireSpecial = toBool(tech.passwordRequireSpecial, DEFAULT_POLICY.requireSpecial)
      policy.forbidSpaces = toBool(tech.passwordForbidSpaces, DEFAULT_POLICY.forbidSpaces)
    }

    if (policy.minLength < 4) policy.minLength = 4
    if (policy.maxLength <= policy.minLength) policy.maxLength = policy.minLength + 56
  } catch {
    // не упали: при недоступной БД работаем на дефолтах
  }
  cache = { policy, expires: Date.now() + CACHE_TTL_MS }
  return policy
}

export function validatePasswordSync(
  password: string,
  policy: PasswordPolicy
): { ok: boolean; errors: string[] } {
  const errors: string[] = []
  if (password.length < policy.minLength) errors.push(`Минимум ${policy.minLength} символов`)
  if (password.length > policy.maxLength) errors.push(`Максимум ${policy.maxLength} символов`)
  if (policy.forbidSpaces && /\s/.test(password)) errors.push('Пробелы в пароле не допускаются')
  if (policy.requireLower && !/[a-zа-яё]/.test(password)) errors.push('Нужна строчная буква')
  if (policy.requireUpper && !/[A-ZА-ЯЁ]/.test(password)) errors.push('Нужна заглавная буква')
  if (policy.requireDigit && !/\d/.test(password)) errors.push('Нужна цифра')
  if (policy.requireSpecial && !/[^\p{L}\p{N}\s]/u.test(password)) errors.push('Нужен спецсимвол')
  return { ok: errors.length === 0, errors }
}

export async function validatePassword(password: string): Promise<{ ok: boolean; errors: string[] }> {
  const policy = await getPasswordPolicy()
  return validatePasswordSync(password, policy)
}
