import { db } from '../db';
import { membersTable, attendanceTable } from '../db/schema';
import { type RecordAttendanceManual, type Attendance } from '../schema';
import { eq, and } from 'drizzle-orm';

export const recordAttendanceManual = async (input: RecordAttendanceManual): Promise<Attendance> => {
  try {
    // 1. Validate member exists and is active
    const members = await db.select()
      .from(membersTable)
      .where(eq(membersTable.id, input.member_id))
      .execute();

    if (members.length === 0) {
      throw new Error('Member not found');
    }

    const member = members[0];
    if (!member.is_active) {
      throw new Error('Member is not active');
    }

    // 2. Check if attendance already recorded for this date
    const existingAttendance = await db.select()
      .from(attendanceTable)
      .where(
        and(
          eq(attendanceTable.member_id, input.member_id),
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
        member_id: input.member_id,
        training_date: input.training_date,
        is_present: true, // Manual recording always marks as present
        recorded_by: input.recorded_by
      })
      .returning()
      .execute();

    // 4. Return attendance record
    return result[0];
  } catch (error) {
    console.error('Manual attendance recording failed:', error);
    throw error;
  }
};