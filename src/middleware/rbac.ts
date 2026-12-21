import * as db from '../db'
import type { User } from '../types'

interface PermCache { v: Array<{ perm_key: string; label: string; group_name: string; sort_order: number }> | null; ts: number }

let permsCache: PermCache = { v: null, ts: 0 }
let rolePermsCache: Record<number, Set<string>> = {}

export const PERMISSIONS = [
  { key: 'products.view',      label: 'Просмотр товаров',           group: 'products' },
  { key: 'products.create',    label: 'Создание товаров',           group: 'products' },
  { key: 'products.edit',      label: 'Редактирование товаров',     group: 'products' },
  { key: 'products.delete',    label: 'Удаление товаров',           group: 'products' },
  { key: 'products.reorder',   label: 'Порядок товаров',            group: 'products' },
  { key: 'products.duplicate', label: 'Дублирование товаров',       group: 'products' },
  { key: 'products.import',    label: 'Импорт товаров',             group: 'products' },
  { key: 'products.export',    label: 'Экспорт товаров',            group: 'products' },
  { key: 'categories.edit',    label: 'Редактирование категорий',   group: 'categories' },
  { key: 'categories.delete',  label: 'Удаление категорий',         group: 'categories' },
  { key: 'slider.edit',        label: 'Редактирование слайдера',    group: 'content' },
  { key: 'content.edit',       label: 'Редактирование текстов',     group: 'content' },
  { key: 'delivery.edit',      label: 'Редактирование доставки',    group: 'content' },
  { key: 'pages.edit',         label: 'Редактирование страниц',     group: 'content' },
  { key: 'media.upload',       label: 'Загрузка изображений',       group: 'media' },
  { key: 'media.manage',       label: 'Медиабиблиотека',            group: 'media' },
  { key: 'orders.view',        label: 'Просмотр заявок',            group: 'orders' },
  { key: 'orders.edit',        label: 'Обработка заявок',           group: 'orders' },
  { key: 'orders.export',      label: 'Экспорт заявок',             group: 'orders' },
  { key: 'logs.view',          label: 'Журнал действий',            group: 'system' },
  { key: 'users.manage',       label: 'Пользователи и роли',        group: 'system' },
  { key: 'settings.general',   label: 'Общие настройки',            group: 'system' },
  { key: 'settings.tech',      label: 'Технические настройки',      group: 'system' },
  { key: 'settings.design',    label: 'Дизайн и карточки',          group: 'system' },
  { key: 'settings.seo',       label: 'SEO',                        group: 'system' },
  { key: 'backup.manage',      label: 'Бэкапы и сброс',             group: 'system' },
] as const

export type PermissionKey = typeof PERMISSIONS[number]['key']

export async function ensurePermissionsSeeded(): Promise<void> {
  for (let i = 0; i < PERMISSIONS.length; i++) {
    const p = PERMISSIONS[i]
    await db.queryExec(
      'INSERT INTO permissions (perm_key,label,group_name,sort_order) VALUES (?,?,?,?) ' +
      'ON DUPLICATE KEY UPDATE label=VALUES(label), group_name=VALUES(group_name)',
      [p.key, p.label, p.group, i]
    )
  }
}

export async function getAllPermissions() {
  if (permsCache.v && Date.now() - permsCache.ts < 60000) return permsCache.v
  const rows = await db.queryRows<{ perm_key: string; label: string; group_name: string; sort_order: number }>(
    'SELECT * FROM permissions ORDER BY sort_order ASC'
  )
  permsCache = { v: rows, ts: Date.now() }
  return rows
}

export async function getRolePermissions(roleId: number): Promise<Set<string>> {
  if (rolePermsCache[roleId]) return rolePermsCache[roleId]
  const rows = await db.queryRows<{ permission_key: string }>(
    'SELECT permission_key FROM role_permissions WHERE role_id=? AND allowed=1',
    [roleId]
  )
  const set = new Set(rows.map(r => r.permission_key))
  rolePermsCache[roleId] = set
  return set
}

export function invalidateRoleCache(roleId?: number): void {
  if (roleId) delete rolePermsCache[roleId]
  else rolePermsCache = {}
}

export async function getPermissionsForUser(user: User | null | undefined): Promise<Set<string>> {
  if (!user) return new Set()
  const roles = await db.queryRows<{ id: number }>('SELECT * FROM roles WHERE slug=?', [user.role])
  if (!roles.length) return new Set()
  return getRolePermissions(roles[0].id)
}
