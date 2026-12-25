import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const mediaSourceEnum = pgEnum('media_source', ['tmdb', 'anilist']);
export const mediaTypeEnum = pgEnum('media_type', ['movie', 'tv', 'anime']);
export const entryStatusEnum = pgEnum('entry_status', [
  'watching',
  'completed',
  'planned',
  'dropped',
]);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    username: text('username').notNull(),
    email: text('email').notNull(),
    emailVerified: boolean('email_verified').notNull().default(false),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex('users_username_unique_idx').on(table.username),
    uniqueIndex('users_email_unique_idx').on(table.email),
    uniqueIndex('users_username_lower_unique_idx').on(
      sql`lower(${table.username})`
    ),
  ]
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [
    uniqueIndex('sessions_token_unique_idx').on(table.token),
    index('sessions_user_id_idx').on(table.userId),
  ]
);

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', {
      withTimezone: true,
    }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('accounts_user_id_idx').on(table.userId)]
);

export const verifications = pgTable(
  'verifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('verifications_identifier_idx').on(table.identifier)]
);

export const mediaItems = pgTable(
  'media_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: text('external_id').notNull(),
    source: mediaSourceEnum('source').notNull(),
    type: mediaTypeEnum('type').notNull(),
    title: text('title').notNull(),
    posterUrl: text('poster_url'),
    releaseYear: smallint('release_year'),
    totalEpisodes: integer('total_episodes'),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex('media_items_source_external_type_unique_idx').on(
      table.source,
      table.externalId,
      table.type
    ),
    index('media_items_type_idx').on(table.type),
    check(
      'media_items_total_episodes_positive',
      sql`${table.totalEpisodes} IS NULL OR ${table.totalEpisodes} > 0`
    ),
  ]
);

export const userEntries = pgTable(
  'user_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mediaItemId: uuid('media_item_id')
      .notNull()
      .references(() => mediaItems.id, { onDelete: 'cascade' }),
    status: entryStatusEnum('status').notNull().default('planned'),
    progress: integer('progress').notNull().default(0),
    score: smallint('score'),
    review: text('review'),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex('user_entries_user_media_unique_idx').on(
      table.userId,
      table.mediaItemId
    ),
    index('user_entries_user_status_idx').on(table.userId, table.status),
    index('user_entries_user_updated_at_idx').on(table.userId, table.updatedAt),
    check('user_entries_progress_non_negative', sql`${table.progress} >= 0`),
    check(
      'user_entries_score_range',
      sql`${table.score} IS NULL OR (${table.score} >= 1 AND ${table.score} <= 10)`
    ),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  entries: many(userEntries),
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const mediaItemsRelations = relations(mediaItems, ({ many }) => ({
  entries: many(userEntries),
}));

export const userEntriesRelations = relations(userEntries, ({ one }) => ({
  user: one(users, {
    fields: [userEntries.userId],
    references: [users.id],
  }),
  mediaItem: one(mediaItems, {
    fields: [userEntries.mediaItemId],
    references: [mediaItems.id],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type SessionRecord = typeof sessions.$inferSelect;
export type AccountRecord = typeof accounts.$inferSelect;
export type VerificationRecord = typeof verifications.$inferSelect;
export type MediaItemRecord = typeof mediaItems.$inferSelect;
export type UserEntryRecord = typeof userEntries.$inferSelect;
