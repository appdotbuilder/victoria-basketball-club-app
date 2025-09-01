import { serial, text, pgTable, timestamp, integer, boolean, numeric, pgEnum, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const feeStatusEnum = pgEnum('fee_status', ['UNPAID', 'PENDING', 'PAID']);
export const userRoleEnum = pgEnum('user_role', ['ADMIN', 'COACH']);

// Members table
export const membersTable = pgTable('members', {
  id: serial('id').primaryKey(),
  member_number: text('member_number').notNull().unique(), // Generated unique member number
  qr_code: text('qr_code').notNull().unique(), // Generated QR code string
  full_name: text('full_name').notNull(),
  birth_date: timestamp('birth_date').notNull(),
  school_class: text('school_class').notNull(),
  home_address: text('home_address').notNull(),
  parent_name: text('parent_name').notNull(),
  parent_phone: text('parent_phone').notNull(),
  medical_condition: text('medical_condition'), // Nullable - optional medical condition
  photo_url: text('photo_url'), // Nullable - optional photo
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Attendance table
export const attendanceTable = pgTable('attendance', {
  id: serial('id').primaryKey(),
  member_id: integer('member_id').references(() => membersTable.id).notNull(),
  training_date: timestamp('training_date').notNull(),
  is_present: boolean('is_present').default(true).notNull(),
  recorded_by: text('recorded_by').notNull(), // Coach/admin who recorded
  created_at: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  // Unique constraint to prevent duplicate attendance records
  uniqueMemberTrainingDate: uniqueIndex('unique_member_training_date').on(table.member_id, table.training_date),
}));

// Monthly fees table
export const monthlyFeesTable = pgTable('monthly_fees', {
  id: serial('id').primaryKey(),
  member_id: integer('member_id').references(() => membersTable.id).notNull(),
  fee_month: text('fee_month').notNull(), // Format: YYYY-MM
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(), // Fee amount
  status: feeStatusEnum('status').default('UNPAID').notNull(),
  payment_proof_url: text('payment_proof_url'), // Nullable - URL to uploaded payment proof
  payment_date: timestamp('payment_date'), // Nullable - when payment was made
  created_at: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  // Unique constraint to prevent duplicate fee records for same member and month
  uniqueMemberMonth: uniqueIndex('unique_member_month').on(table.member_id, table.fee_month),
}));

// Admin users table (for authentication)
export const adminUsersTable = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  password_hash: text('password_hash').notNull(), // Hashed password
  role: userRoleEnum('role').default('COACH').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const membersRelations = relations(membersTable, ({ many }) => ({
  attendance: many(attendanceTable),
  monthly_fees: many(monthlyFeesTable),
}));

export const attendanceRelations = relations(attendanceTable, ({ one }) => ({
  member: one(membersTable, {
    fields: [attendanceTable.member_id],
    references: [membersTable.id],
  }),
}));

export const monthlyFeesRelations = relations(monthlyFeesTable, ({ one }) => ({
  member: one(membersTable, {
    fields: [monthlyFeesTable.member_id],
    references: [membersTable.id],
  }),
}));

// TypeScript types for the table schemas
export type Member = typeof membersTable.$inferSelect;
export type NewMember = typeof membersTable.$inferInsert;

export type Attendance = typeof attendanceTable.$inferSelect;
export type NewAttendance = typeof attendanceTable.$inferInsert;

export type MonthlyFee = typeof monthlyFeesTable.$inferSelect;
export type NewMonthlyFee = typeof monthlyFeesTable.$inferInsert;

export type AdminUser = typeof adminUsersTable.$inferSelect;
export type NewAdminUser = typeof adminUsersTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  members: membersTable,
  attendance: attendanceTable,
  monthly_fees: monthlyFeesTable,
  admin_users: adminUsersTable,
};