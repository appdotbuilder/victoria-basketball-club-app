import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  memberRegistrationSchema,
  recordAttendanceByQRSchema,
  recordAttendanceManualSchema,
  createMonthlyFeeSchema,
  updateFeePaymentSchema,
  attendanceReportFilterSchema,
  feeReportFilterSchema,
  memberFilterSchema,
} from './schema';

// Import handlers
import { registerMember } from './handlers/register_member';
import { getMembers } from './handlers/get_members';
import { getMemberById } from './handlers/get_member_by_id';
import { validateQRCode } from './handlers/validate_qr_code';
import { recordAttendanceByQR } from './handlers/record_attendance_qr';
import { recordAttendanceManual } from './handlers/record_attendance_manual';
import { getAttendanceReport } from './handlers/get_attendance_report';
import { createMonthlyFee } from './handlers/create_monthly_fee';
import { updateFeePayment } from './handlers/update_fee_payment';
import { getMonthlyFees } from './handlers/get_monthly_fees';
import { getMemberFeeStatus } from './handlers/get_member_fee_status';
import { sendFeeReminder } from './handlers/send_fee_reminder';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Member registration (public - for parents)
  registerMember: publicProcedure
    .input(memberRegistrationSchema)
    .mutation(({ input }) => registerMember(input)),

  // Member management (admin/coach)
  getMembers: publicProcedure
    .input(memberFilterSchema.optional())
    .query(({ input }) => getMembers(input)),

  getMemberById: publicProcedure
    .input(z.number())
    .query(({ input }) => getMemberById(input)),

  // QR code validation (coach)
  validateQRCode: publicProcedure
    .input(z.string())
    .query(({ input }) => validateQRCode(input)),

  // Attendance management (coach)
  recordAttendanceByQR: publicProcedure
    .input(recordAttendanceByQRSchema)
    .mutation(({ input }) => recordAttendanceByQR(input)),

  recordAttendanceManual: publicProcedure
    .input(recordAttendanceManualSchema)
    .mutation(({ input }) => recordAttendanceManual(input)),

  getAttendanceReport: publicProcedure
    .input(attendanceReportFilterSchema.optional())
    .query(({ input }) => getAttendanceReport(input)),

  // Monthly fee management (admin)
  createMonthlyFee: publicProcedure
    .input(createMonthlyFeeSchema)
    .mutation(({ input }) => createMonthlyFee(input)),

  updateFeePayment: publicProcedure
    .input(updateFeePaymentSchema)
    .mutation(({ input }) => updateFeePayment(input)),

  getMonthlyFees: publicProcedure
    .input(feeReportFilterSchema.optional())
    .query(({ input }) => getMonthlyFees(input)),

  // Fee status checking (parents/admin)
  getMemberFeeStatus: publicProcedure
    .input(z.object({
      member_id: z.number(),
      fee_month: z.string().optional(),
    }))
    .query(({ input }) => getMemberFeeStatus(input.member_id, input.fee_month)),

  // Fee reminders (admin)
  sendFeeReminder: publicProcedure
    .input(z.object({
      member_ids: z.array(z.number()),
      fee_month: z.string(),
    }))
    .mutation(({ input }) => sendFeeReminder(input.member_ids, input.fee_month)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Victoria Basketball Club TRPC server listening at port: ${port}`);
}

start();