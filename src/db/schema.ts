import { relations, sql } from 'drizzle-orm';
import {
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
    username: text('username').notNull(),
    email: text('email').notNull(),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('users_username_unique_idx').on(table.username),
    uniqueIndex('users_email_unique_idx').on(table.email),
    uniqueIndex('users_username_lower_unique_idx').on(
      sql`lower(${table.username})`
    ),
  ]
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
export type MediaItemRecord = typeof mediaItems.$inferSelect;
export type UserEntryRecord = typeof userEntries.$inferSelect;
