import * as db from '../db'
import type { PoolConnection, ResultSetHeader } from 'mysql2/promise'

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await db.getConnection()
  try {
    await conn.beginTransaction()
    const r = await fn(conn)
    await conn.commit()
    return r
  } catch (e) {
    await conn.rollback()
    throw e
  } finally {
    conn.release()
  }
}

/** SELECT внутри транзакции. */
export async function tQueryRows<T = any>(conn: PoolConnection, sql: string, params?: unknown[]): Promise<T[]> {
  const [rows] = await conn.query(sql, params || [])
  return rows as T[]
}

/** INSERT/UPDATE/DELETE внутри транзакции. */
export async function tExec(conn: PoolConnection, sql: string, params?: unknown[]): Promise<ResultSetHeader> {
  const [result] = await conn.query<ResultSetHeader>(sql, params || [])
  return result
}
