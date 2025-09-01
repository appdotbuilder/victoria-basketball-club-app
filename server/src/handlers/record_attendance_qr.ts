import { db } from '../db';
import { membersTable, attendanceTable } from '../db/schema';
import { type RecordAttendanceByQR, type Attendance } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function recordAttendanceByQR(input: RecordAttendanceByQR): Promise<Attendance> {
  try {
    // 1. Validate QR code and get member information
    const members = await db.select()
      .from(membersTable)
      .where(eq(membersTable.qr_code, input.qr_code))
      .execute();

    if (members.length === 0) {
      throw new Error('Invalid QR code - member not found');
    }

    const member = members[0];

    // Check if member is active
    if (!member.is_active) {
      throw new Error('Member is not active');
    }

    // 2. Check if attendance already recorded for this date
    const existingAttendance = await db.select()
      .from(attendanceTable)
      .where(
        and(
          eq(attendanceTable.member_id, member.id),
          eq(attendanceTable.training_date, input.training_date)
        )
      )
      .execute();

    if (existingAttendance.length > 0) {
      throw new Error('Attendance already recorded for this date');
    }

    // 3. Record new attendance entry
    const result = await db.insert(attendanceTable)
      .values({
        member_id: member.id,
        training_date: input.training_date,
        is_present: true, // QR scan always means present
        recorded_by: input.recorded_by
      })
      .returning()
      .execute();

    // 4. Return attendance record
    const attendance = result[0];
    return {
      ...attendance,
      // No numeric conversions needed - all fields are correct types
    };
  } catch (error) {
    console.error('QR attendance recording failed:', error);
    throw error;
  }
}