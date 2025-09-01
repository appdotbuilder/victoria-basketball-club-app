import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, attendanceTable } from '../db/schema';
import { type AttendanceReportFilter } from '../schema';
import { getAttendanceReport } from '../handlers/get_attendance_report';

// Test data
const testMember1 = {
  member_number: 'M001',
  qr_code: 'QR001',
  full_name: 'John Doe',
  birth_date: new Date('2010-01-15'),
  school_class: 'Kelas 5 SD',
  home_address: 'Jl. Test 123',
  parent_name: 'Jane Doe',
  parent_phone: '081234567890',
  medical_condition: null,
  photo_url: null,
  is_active: true,
};

const testMember2 = {
  member_number: 'M002',
  qr_code: 'QR002',
  full_name: 'Alice Smith',
  birth_date: new Date('2011-03-20'),
  school_class: 'Kelas 4 SD',
  home_address: 'Jl. Test 456',
  parent_name: 'Bob Smith',
  parent_phone: '087654321098',
  medical_condition: 'Asthma',
  photo_url: null,
  is_active: true,
};

describe('getAttendanceReport', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all attendance records when no filter is provided', async () => {
    // Create test members
    const [member1, member2] = await db.insert(membersTable)
      .values([testMember1, testMember2])
      .returning()
      .execute();

    // Create attendance records
    const attendanceRecords = [
      {
        member_id: member1.id,
        training_date: new Date('2024-01-15T10:00:00Z'),
        is_present: true,
        recorded_by: 'Coach A',
      },
      {
        member_id: member2.id,
        training_date: new Date('2024-01-16T10:00:00Z'),
        is_present: false,
        recorded_by: 'Coach B',
      },
      {
        member_id: member1.id,
        training_date: new Date('2024-01-17T10:00:00Z'),
        is_present: true,
        recorded_by: 'Coach A',
      },
    ];

    await db.insert(attendanceTable)
      .values(attendanceRecords)
      .execute();

    const result = await getAttendanceReport();

    expect(result).toHaveLength(3);
    expect(result[0].training_date).toBeInstanceOf(Date);
    expect(result[0].created_at).toBeInstanceOf(Date);
    
    // Should be ordered by training_date desc (most recent first)
    expect(result[0].training_date.getTime()).toBeGreaterThan(result[1].training_date.getTime());
  });

  it('should filter by member_id correctly', async () => {
    // Create test members
    const [member1, member2] = await db.insert(membersTable)
      .values([testMember1, testMember2])
      .returning()
      .execute();

    // Create attendance records for both members
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-15T10:00:00Z'),
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member2.id,
          training_date: new Date('2024-01-16T10:00:00Z'),
          is_present: true,
          recorded_by: 'Coach B',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      member_id: member1.id,
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(1);
    expect(result[0].member_id).toEqual(member1.id);
    expect(result[0].recorded_by).toEqual('Coach A');
  });

  it('should filter by date range correctly', async () => {
    // Create test member
    const [member1] = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create attendance records with different dates
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-10T10:00:00Z'), // Before range
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-15T10:00:00Z'), // Within range
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-20T10:00:00Z'), // Within range
          is_present: false,
          recorded_by: 'Coach B',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-25T10:00:00Z'), // After range
          is_present: true,
          recorded_by: 'Coach A',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      start_date: new Date('2024-01-14'),
      end_date: new Date('2024-01-21'),
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(2);
    result.forEach(attendance => {
      if (filter.start_date) {
        expect(attendance.training_date.getTime() >= filter.start_date.getTime()).toBe(true);
      }
      if (filter.end_date) {
        expect(attendance.training_date.getTime() <= filter.end_date.getTime()).toBe(true);
      }
    });
  });

  it('should filter by specific month correctly', async () => {
    // Create test member
    const [member1] = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create attendance records across different months
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-15T10:00:00Z'), // January 2024
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-25T10:00:00Z'), // January 2024
          is_present: false,
          recorded_by: 'Coach B',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-02-05T10:00:00Z'), // February 2024
          is_present: true,
          recorded_by: 'Coach A',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      month: '2024-01',
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(2);
    result.forEach(attendance => {
      const month = attendance.training_date.getMonth(); // 0-indexed
      const year = attendance.training_date.getFullYear();
      expect(year).toEqual(2024);
      expect(month).toEqual(0); // January is 0
    });
  });

  it('should combine multiple filters correctly', async () => {
    // Create test members
    const [member1, member2] = await db.insert(membersTable)
      .values([testMember1, testMember2])
      .returning()
      .execute();

    // Create attendance records
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-15T10:00:00Z'),
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-25T10:00:00Z'),
          is_present: false,
          recorded_by: 'Coach B',
        },
        {
          member_id: member2.id,
          training_date: new Date('2024-01-20T10:00:00Z'),
          is_present: true,
          recorded_by: 'Coach A',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      member_id: member1.id,
      start_date: new Date('2024-01-20'),
      end_date: new Date('2024-01-30'),
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(1);
    expect(result[0].member_id).toEqual(member1.id);
    expect(result[0].training_date.getTime()).toEqual(new Date('2024-01-25T10:00:00Z').getTime());
    expect(result[0].is_present).toBe(false);
  });

  it('should handle start_date filter only', async () => {
    // Create test member
    const [member1] = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create attendance records
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-10T10:00:00Z'), // Before start_date
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-20T10:00:00Z'), // After start_date
          is_present: true,
          recorded_by: 'Coach B',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      start_date: new Date('2024-01-15'),
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(1);
    if (filter.start_date) {
      expect(result[0].training_date.getTime() >= filter.start_date.getTime()).toBe(true);
    }
  });

  it('should handle end_date filter only', async () => {
    // Create test member
    const [member1] = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create attendance records
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-10T10:00:00Z'), // Before end_date
          is_present: true,
          recorded_by: 'Coach A',
        },
        {
          member_id: member1.id,
          training_date: new Date('2024-01-25T10:00:00Z'), // After end_date
          is_present: true,
          recorded_by: 'Coach B',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      end_date: new Date('2024-01-20'),
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(1);
    if (filter.end_date) {
      expect(result[0].training_date.getTime() <= filter.end_date.getTime()).toBe(true);
    }
  });

  it('should return empty array when no records match filter', async () => {
    // Create test member
    const [member1] = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create attendance record
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-15T10:00:00Z'),
          is_present: true,
          recorded_by: 'Coach A',
        },
      ])
      .execute();

    const filter: AttendanceReportFilter = {
      member_id: 999, // Non-existent member
    };

    const result = await getAttendanceReport(filter);

    expect(result).toHaveLength(0);
  });

  it('should return all fields correctly structured', async () => {
    // Create test member
    const [member1] = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create attendance record
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member1.id,
          training_date: new Date('2024-01-15T10:00:00Z'),
          is_present: true,
          recorded_by: 'Coach A',
        },
      ])
      .execute();

    const result = await getAttendanceReport();

    expect(result).toHaveLength(1);
    const attendance = result[0];
    
    // Verify all required fields are present with correct types
    expect(typeof attendance.id).toBe('number');
    expect(typeof attendance.member_id).toBe('number');
    expect(attendance.training_date).toBeInstanceOf(Date);
    expect(typeof attendance.is_present).toBe('boolean');
    expect(typeof attendance.recorded_by).toBe('string');
    expect(attendance.created_at).toBeInstanceOf(Date);
    
    // Verify values
    expect(attendance.member_id).toEqual(member1.id);
    expect(attendance.is_present).toBe(true);
    expect(attendance.recorded_by).toEqual('Coach A');
  });
});