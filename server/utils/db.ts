import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

const LOCAL_DATABASE_HOSTS = ['localhost', '127.0.0.1']

const databaseUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined
const isHostedDatabase = databaseUrl ? !LOCAL_DATABASE_HOSTS.includes(databaseUrl.hostname) : false
const ssl = isHostedDatabase ? { rejectUnauthorized: false } : false

export const db = drizzle({ client: new Pool({ connectionString: process.env.DATABASE_URL, ssl }) })
