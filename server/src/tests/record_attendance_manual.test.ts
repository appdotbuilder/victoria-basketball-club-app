import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, attendanceTable } from '../db/schema';
import { type RecordAttendanceManual } from '../schema';
import { recordAttendanceManual } from '../handlers/record_attendance_manual';
import { eq, and } from 'drizzle-orm';

describe('recordAttendanceManual', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create a test member
  const createTestMember = async (isActive = true) => {
    const result = await db.insert(membersTable)
      .values({
        member_number: 'TEST001',
        qr_code: 'qr_test_001',
        full_name: 'Test Member',
        birth_date: new Date('2010-01-01'),
        school_class: 'Class 5A',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        is_active: isActive
      })
      .returning()
      .execute();
    return result[0];
  };

  it('should record attendance for valid member', async () => {
    const member = await createTestMember();
    
    const input: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach John'
    };

    const result = await recordAttendanceManual(input);

    // Verify basic fields
    expect(result.member_id).toEqual(member.id);
    expect(result.training_date).toEqual(new Date('2024-01-15'));
    expect(result.is_present).toBe(true);
    expect(result.recorded_by).toEqual('Coach John');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save attendance record to database', async () => {
    const member = await createTestMember();
    
    const input: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach Jane'
    };

    const result = await recordAttendanceManual(input);

    // Query database to verify record was saved
    const attendanceRecords = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, result.id))
      .execute();

    expect(attendanceRecords).toHaveLength(1);
    const savedRecord = attendanceRecords[0];
    expect(savedRecord.member_id).toEqual(member.id);
    expect(savedRecord.training_date).toEqual(new Date('2024-01-15'));
    expect(savedRecord.is_present).toBe(true);
    expect(savedRecord.recorded_by).toEqual('Coach Jane');
    expect(savedRecord.created_at).toBeInstanceOf(Date);
  });

  it('should throw error when member does not exist', async () => {
    const input: RecordAttendanceManual = {
      member_id: 99999, // Non-existent member ID
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach John'
    };

    await expect(recordAttendanceManual(input)).rejects.toThrow(/member not found/i);
  });

  it('should throw error when member is not active', async () => {
    const inactiveMember = await createTestMember(false); // Create inactive member
    
    const input: RecordAttendanceManual = {
      member_id: inactiveMember.id,
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach John'
    };

    await expect(recordAttendanceManual(input)).rejects.toThrow(/member is not active/i);
  });

  it('should throw error when attendance already recorded for the date', async () => {
    const member = await createTestMember();
    
    // First record attendance
    const input: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach John'
    };

    await recordAttendanceManual(input);

    // Try to record again for the same date
    const duplicateInput: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-15'), // Same date
      recorded_by: 'Coach Jane'
    };

    await expect(recordAttendanceManual(duplicateInput)).rejects.toThrow(/attendance already recorded/i);
  });

  it('should allow recording attendance for different dates', async () => {
    const member = await createTestMember();
    
    // Record attendance for first date
    const input1: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach John'
    };

    const result1 = await recordAttendanceManual(input1);

    // Record attendance for different date
    const input2: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-16'), // Different date
      recorded_by: 'Coach Jane'
    };

    const result2 = await recordAttendanceManual(input2);

    // Both should succeed
    expect(result1.id).toBeDefined();
    expect(result2.id).toBeDefined();
    expect(result1.id).not.toEqual(result2.id);

    // Verify both records exist in database
    const allAttendance = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.member_id, member.id))
      .execute();

    expect(allAttendance).toHaveLength(2);
    expect(allAttendance[0].training_date).not.toEqual(allAttendance[1].training_date);
  });

  it('should allow different members to have attendance on same date', async () => {
    const member1 = await createTestMember();
    
    // Create second member
    const member2Result = await db.insert(membersTable)
      .values({
        member_number: 'TEST002',
        qr_code: 'qr_test_002',
        full_name: 'Test Member 2',
        birth_date: new Date('2010-02-01'),
        school_class: 'Class 5B',
        home_address: 'Test Address 2',
        parent_name: 'Test Parent 2',
        parent_phone: '0987654321',
        is_active: true
      })
      .returning()
      .execute();
    const member2 = member2Result[0];

    const trainingDate = new Date('2024-01-15');

    // Record attendance for both members on same date
    const input1: RecordAttendanceManual = {
      member_id: member1.id,
      training_date: trainingDate,
      recorded_by: 'Coach John'
    };

    const input2: RecordAttendanceManual = {
      member_id: member2.id,
      training_date: trainingDate, // Same date, different member
      recorded_by: 'Coach Jane'
    };

    const result1 = await recordAttendanceManual(input1);
    const result2 = await recordAttendanceManual(input2);

    // Both should succeed
    expect(result1.id).toBeDefined();
    expect(result2.id).toBeDefined();
    expect(result1.member_id).toEqual(member1.id);
    expect(result2.member_id).toEqual(member2.id);
    expect(result1.training_date).toEqual(trainingDate);
    expect(result2.training_date).toEqual(trainingDate);
  });

  it('should always mark manual attendance as present', async () => {
    const member = await createTestMember();
    
    const input: RecordAttendanceManual = {
      member_id: member.id,
      training_date: new Date('2024-01-15'),
      recorded_by: 'Coach Test'
    };

    const result = await recordAttendanceManual(input);

    // Manual attendance should always be marked as present
    expect(result.is_present).toBe(true);
  });
});