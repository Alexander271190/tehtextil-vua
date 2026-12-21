import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise'

export const pool: Pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'tehtextil',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tehtextil',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z',
  allowPublicKeyRetrieval: true,
})

/**
 * Универсальный хелпер. Тип T — тип возвращаемого значения:
 *   SELECT → db.query<RowDataPacket[]>(...)
 *   INSERT → db.query<ResultSetHeader>(...)
 */
export async function query<T = any>(sql: string, params?: unknown[]): Promise<T> {
  const [rows] = await pool.query(sql, params || [])
  return rows as T
}

/** Явный SELECT-хелпер: возвращает массив строк заданного типа. */
export async function queryRows<T = RowDataPacket>(sql: string, params?: unknown[]): Promise<T[]> {
  const [rows] = await pool.query(sql, params || [])
  return rows as T[]
}

/** Явный INSERT/UPDATE/DELETE-хелпер. */
export async function queryExec(sql: string, params?: unknown[]): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(sql, params || [])
  return result
}

export async function getConnection(): Promise<PoolConnection> {
  return pool.getConnection()
}
