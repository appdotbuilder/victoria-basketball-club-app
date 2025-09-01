import { z } from 'zod';

// Member registration schema
export const memberRegistrationSchema = z.object({
  full_name: z.string().min(1, 'Nama lengkap wajib diisi'),
  birth_date: z.coerce.date(),
  school_class: z.string().min(1, 'Sekolah/Kelas wajib diisi'),
  home_address: z.string().min(1, 'Alamat rumah wajib diisi'),
  parent_name: z.string().min(1, 'Nama orang tua wajib diisi'),
  parent_phone: z.string().min(10, 'Nomor HP minimal 10 digit'),
  medical_condition: z.string().nullable(), // Optional medical condition
  photo_url: z.string().url().nullable(), // Optional photo
});

export type MemberRegistration = z.infer<typeof memberRegistrationSchema>;

// Member schema (after registration)
export const memberSchema = z.object({
  id: z.number(),
  member_number: z.string(),
  qr_code: z.string(),
  full_name: z.string(),
  birth_date: z.coerce.date(),
  school_class: z.string(),
  home_address: z.string(),
  parent_name: z.string(),
  parent_phone: z.string(),
  medical_condition: z.string().nullable(),
  photo_url: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
});

export type Member = z.infer<typeof memberSchema>;

// Attendance schema
export const attendanceSchema = z.object({
  id: z.number(),
  member_id: z.number(),
  training_date: z.coerce.date(),
  is_present: z.boolean(),
  recorded_by: z.string(), // Coach/admin who recorded
  created_at: z.coerce.date(),
});

export type Attendance = z.infer<typeof attendanceSchema>;

// Attendance input schemas
export const recordAttendanceByQRSchema = z.object({
  qr_code: z.string(),
  training_date: z.coerce.date(),
  recorded_by: z.string(),
});

export type RecordAttendanceByQR = z.infer<typeof recordAttendanceByQRSchema>;

export const recordAttendanceManualSchema = z.object({
  member_id: z.number(),
  training_date: z.coerce.date(),
  recorded_by: z.string(),
});

export type RecordAttendanceManual = z.infer<typeof recordAttendanceManualSchema>;

// Monthly fee schema
export const monthlyFeeSchema = z.object({
  id: z.number(),
  member_id: z.number(),
  fee_month: z.string(), // Format: YYYY-MM
  amount: z.number(),
  status: z.enum(['UNPAID', 'PENDING', 'PAID']),
  payment_proof_url: z.string().nullable(),
  payment_date: z.coerce.date().nullable(),
  created_at: z.coerce.date(),
});

export type MonthlyFee = z.infer<typeof monthlyFeeSchema>;

// Monthly fee input schemas
export const createMonthlyFeeSchema = z.object({
  member_id: z.number(),
  fee_month: z.string().regex(/^\d{4}-\d{2}$/, 'Format bulan harus YYYY-MM'),
  amount: z.number().positive(),
});

export type CreateMonthlyFee = z.infer<typeof createMonthlyFeeSchema>;

export const updateFeePaymentSchema = z.object({
  fee_id: z.number(),
  status: z.enum(['PENDING', 'PAID']),
  payment_proof_url: z.string().url().nullable(),
  payment_date: z.coerce.date().optional(),
});

export type UpdateFeePayment = z.infer<typeof updateFeePaymentSchema>;

// Admin user schema (for authentication)
export const adminUserSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string().email(),
  role: z.enum(['ADMIN', 'COACH']),
  created_at: z.coerce.date(),
});

export type AdminUser = z.infer<typeof adminUserSchema>;

// Report schemas
export const attendanceReportFilterSchema = z.object({
  member_id: z.number().optional(),
  start_date: z.coerce.date().optional(),
  end_date: z.coerce.date().optional(),
  month: z.string().optional(), // Format: YYYY-MM
});

export type AttendanceReportFilter = z.infer<typeof attendanceReportFilterSchema>;

export const feeReportFilterSchema = z.object({
  member_id: z.number().optional(),
  fee_month: z.string().optional(), // Format: YYYY-MM
  status: z.enum(['UNPAID', 'PENDING', 'PAID']).optional(),
});

export type FeeReportFilter = z.infer<typeof feeReportFilterSchema>;

// Member search/filter schema
export const memberFilterSchema = z.object({
  name: z.string().optional(),
  school: z.string().optional(),
  is_active: z.boolean().optional(),
});

export type MemberFilter = z.infer<typeof memberFilterSchema>;

// Member with related data schema (for dashboard)
export const memberWithDetailsSchema = z.object({
  id: z.number(),
  member_number: z.string(),
  qr_code: z.string(),
  full_name: z.string(),
  birth_date: z.coerce.date(),
  school_class: z.string(),
  home_address: z.string(),
  parent_name: z.string(),
  parent_phone: z.string(),
  medical_condition: z.string().nullable(),
  photo_url: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  current_fee_status: z.enum(['UNPAID', 'PENDING', 'PAID']).nullable(),
  total_attendances: z.number(),
});

export type MemberWithDetails = z.infer<typeof memberWithDetailsSchema>;

// Validate QR response schema
export const validateQRResponseSchema = z.object({
  is_valid: z.boolean(),
  member: memberSchema.nullable(),
  current_fee_status: z.enum(['UNPAID', 'PENDING', 'PAID']).nullable(),
  message: z.string(),
});

export type ValidateQRResponse = z.infer<typeof validateQRResponseSchema>;