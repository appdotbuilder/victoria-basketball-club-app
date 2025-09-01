import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, attendanceTable } from '../db/schema';
import { type RecordAttendanceByQR } from '../schema';
import { recordAttendanceByQR } from '../handlers/record_attendance_qr';
import { eq, and } from 'drizzle-orm';

// Test member data
const testMember = {
  member_number: 'MEM001',
  qr_code: 'QR123456789',
  full_name: 'John Doe',
  birth_date: new Date('2010-05-15'),
  school_class: 'Grade 5 - Elementary School',
  home_address: '123 Main Street, City',
  parent_name: 'Jane Doe',
  parent_phone: '081234567890',
  medical_condition: null,
  photo_url: null,
  is_active: true
};

// Test input
const testInput: RecordAttendanceByQR = {
  qr_code: 'QR123456789',
  training_date: new Date('2024-01-15T10:00:00Z'),
  recorded_by: 'Coach Smith'
};

describe('recordAttendanceByQR', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should record attendance for valid QR code', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();
    const member = memberResult[0];

    // Record attendance
    const result = await recordAttendanceByQR(testInput);

    // Verify attendance record
    expect(result.id).toBeDefined();
    expect(result.member_id).toEqual(member.id);
    expect(result.training_date).toEqual(testInput.training_date);
    expect(result.is_present).toBe(true);
    expect(result.recorded_by).toEqual('Coach Smith');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save attendance to database', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();
    const member = memberResult[0];

    // Record attendance
    const result = await recordAttendanceByQR(testInput);

    // Query attendance from database
    const attendanceRecords = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, result.id))
      .execute();

    expect(attendanceRecords).toHaveLength(1);
    const attendance = attendanceRecords[0];
    expect(attendance.member_id).toEqual(member.id);
    expect(attendance.training_date).toEqual(testInput.training_date);
    expect(attendance.is_present).toBe(true);
    expect(attendance.recorded_by).toEqual('Coach Smith');
    expect(attendance.created_at).toBeInstanceOf(Date);
  });

  it('should throw error for invalid QR code', async () => {
    const invalidInput: RecordAttendanceByQR = {
      ...testInput,
      qr_code: 'INVALID_QR'
    };

    await expect(recordAttendanceByQR(invalidInput))
      .rejects.toThrow(/invalid qr code - member not found/i);
  });

  it('should throw error for inactive member', async () => {
    // Create inactive member
    const inactiveMember = {
      ...testMember,
      is_active: false
    };

    await db.insert(membersTable)
      .values(inactiveMember)
      .returning()
      .execute();

    await expect(recordAttendanceByQR(testInput))
      .rejects.toThrow(/member is not active/i);
  });

  it('should throw error for duplicate attendance on same date', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();
    const member = memberResult[0];

    // Record first attendance
    await recordAttendanceByQR(testInput);

    // Try to record second attendance for same date
    await expect(recordAttendanceByQR(testInput))
      .rejects.toThrow(/attendance already recorded for this date/i);

    // Verify only one attendance record exists
    const attendanceRecords = await db.select()
      .from(attendanceTable)
      .where(
        and(
          eq(attendanceTable.member_id, member.id),
          eq(attendanceTable.training_date, testInput.training_date)
        )
      )
      .execute();

    expect(attendanceRecords).toHaveLength(1);
  });

  it('should allow attendance for same member on different dates', async () => {
    // Create test member
    await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    // Record attendance for first date
    const firstAttendance = await recordAttendanceByQR(testInput);

    // Record attendance for different date
    const secondInput: RecordAttendanceByQR = {
      ...testInput,
      training_date: new Date('2024-01-16T10:00:00Z')
    };
    const secondAttendance = await recordAttendanceByQR(secondInput);

    // Verify both records are different
    expect(firstAttendance.id).not.toEqual(secondAttendance.id);
    expect(firstAttendance.training_date).not.toEqual(secondAttendance.training_date);
    expect(secondAttendance.training_date).toEqual(secondInput.training_date);
  });

  it('should handle multiple members with different QR codes', async () => {
    // Create first member
    await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    // Create second member with different QR code
    const secondMember = {
      ...testMember,
      member_number: 'MEM002',
      qr_code: 'QR987654321',
      full_name: 'Jane Smith'
    };
    await db.insert(membersTable)
      .values(secondMember)
      .returning()
      .execute();

    // Record attendance for first member
    const firstAttendance = await recordAttendanceByQR(testInput);

    // Record attendance for second member on same date
    const secondInput: RecordAttendanceByQR = {
      ...testInput,
      qr_code: 'QR987654321'
    };
    const secondAttendance = await recordAttendanceByQR(secondInput);

    // Verify both attendance records were created
    expect(firstAttendance.id).not.toEqual(secondAttendance.id);
    expect(firstAttendance.member_id).not.toEqual(secondAttendance.member_id);
    expect(firstAttendance.training_date).toEqual(secondAttendance.training_date);
  });
});