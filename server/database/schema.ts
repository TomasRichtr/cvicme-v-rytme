import type { CheckoutProduct } from '../../shared/checkout'
import type { ExerciseMode } from '../../shared/exercises'
import type { WorkoutItem } from '../../shared/workout/types'
import { sql } from 'drizzle-orm'
import { bigint, boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  plan: text('plan').notNull().default('free'),
  hasCoach: boolean('has_coach').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date())
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date()),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' })
  },
  table => [index('session_userId_idx').on(table.userId)]
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date())
  },
  table => [index('account_userId_idx').on(table.userId)]
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date())
  },
  table => [index('verification_identifier_idx').on(table.identifier)]
)

export const workouts = pgTable('workout', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  rounds: integer('rounds').notNull().default(1),
  roundBreakSeconds: integer('round_break_seconds').notNull().default(0),
  items: jsonb('items').notNull().$type<WorkoutItem[]>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date())
})

export const workoutSessions = pgTable('workout_session', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  workoutId: uuid('workout_id').references(() => workouts.id, { onDelete: 'set null' }),
  workoutName: text('workout_name').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  completedRounds: integer('completed_rounds').notNull().default(0)
})

// Routines reference a saved exercise by name only, so deleting a row never breaks them.
export const customExercise = pgTable(
  'custom_exercise',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    mode: text('mode').notNull().$type<ExerciseMode>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  table => [uniqueIndex('custom_exercise_user_id_name_unique').on(table.userId, table.name)]
)

// A tag is unique per account regardless of case and exists only while a routine of the account uses it.
export const tag = pgTable(
  'tag',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  table => [uniqueIndex('tag_user_id_name_unique').on(table.userId, sql`lower(${table.name})`)]
)

export const workoutTag = pgTable(
  'workout_tag',
  {
    workoutId: uuid('workout_id').notNull().references(() => workouts.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id').notNull().references(() => tag.id, { onDelete: 'cascade' })
  },
  table => [primaryKey({ columns: [table.workoutId, table.tagId] }), index('workout_tag_tag_id_idx').on(table.tagId)]
)

// One row per Coach plan an account was given; the weekly cap of the free plan counts them (`shared/coach/schema.ts`).
export const coachPrompt = pgTable(
  'coach_prompt',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  table => [index('coach_prompt_user_id_created_at_idx').on(table.userId, table.createdAt)]
)

// One row per completed Paddle transaction; the account stays null for a purchase that matched none, or once it is deleted.
export const checkoutOrder = pgTable('checkout_order', {
  id: uuid('id').defaultRandom().primaryKey(),
  eventId: text('event_id').notNull().unique(),
  transactionId: text('transaction_id').notNull().unique(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  email: text('email'),
  product: text('product').$type<CheckoutProduct>().notNull().default('pro'),
  status: text('status').notNull(),
  amount: integer('amount').notNull(),
  currency: text('currency').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
})

// Paddle may deliver an approval before the purchase, so transactionId cannot require an existing order.
export const checkoutRefund = pgTable(
  'checkout_refund',
  {
    eventId: text('event_id').primaryKey(),
    adjustmentId: text('adjustment_id').notNull(),
    transactionId: text('transaction_id').notNull(),
    status: text('status').$type<'pending_approval' | 'approved' | 'rejected'>().notNull(),
    type: text('type').$type<'full' | 'partial'>().notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull()
  },
  table => [
    uniqueIndex('checkout_refund_adjustment_status_idx').on(table.adjustmentId, table.status),
    index('checkout_refund_transaction_idx').on(table.transactionId)
  ]
)

export const rateLimit = pgTable('rateLimit', {
  id: text('id').primaryKey(),
  key: text('key').notNull(),
  count: integer('count').notNull(),
  lastRequest: bigint('lastRequest', { mode: 'number' }).notNull()
})
