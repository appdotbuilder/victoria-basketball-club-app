import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable, attendanceTable } from '../db/schema';
import { type MemberFilter } from '../schema';
import { getMembers } from '../handlers/get_members';

// Test data
const testMember1 = {
  member_number: 'M001',
  qr_code: 'QR001',
  full_name: 'John Doe',
  birth_date: new Date('2010-01-01'),
  school_class: 'SMA Negeri 1',
  home_address: 'Jl. Contoh No. 1',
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
  birth_date: new Date('2011-05-15'),
  school_class: 'SMP Negeri 2',
  home_address: 'Jl. Test No. 2',
  parent_name: 'Bob Smith',
  parent_phone: '081234567891',
  medical_condition: 'Asthma',
  photo_url: 'https://example.com/photo.jpg',
  is_active: false,
};

const testMember3 = {
  member_number: 'M003',
  qr_code: 'QR003',
  full_name: 'Mike Johnson',
  birth_date: new Date('2009-12-31'),
  school_class: 'SMA Negeri 1',
  home_address: 'Jl. Example No. 3',
  parent_name: 'Sarah Johnson',
  parent_phone: '081234567892',
  medical_condition: null,
  photo_url: null,
  is_active: true,
};

describe('getMembers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no members exist', async () => {
    const result = await getMembers();

    expect(result).toEqual([]);
  });

  it('should return all members without filters', async () => {
    // Create test members
    const members = await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .returning()
      .execute();

    const result = await getMembers();

    expect(result).toHaveLength(3);
    
    // Check basic member data - ordered by creation date desc (newest first)
    // Since all created at same time, order may be by ID desc
    const memberNames = result.map(m => m.full_name);
    expect(memberNames).toContain('John Doe');
    expect(memberNames).toContain('Alice Smith');
    expect(memberNames).toContain('Mike Johnson');

    // Check that all required fields are present
    result.forEach(member => {
      expect(member.id).toBeDefined();
      expect(member.member_number).toBeDefined();
      expect(member.qr_code).toBeDefined();
      expect(member.full_name).toBeDefined();
      expect(member.birth_date).toBeInstanceOf(Date);
      expect(member.school_class).toBeDefined();
      expect(member.home_address).toBeDefined();
      expect(member.parent_name).toBeDefined();
      expect(member.parent_phone).toBeDefined();
      expect(member.created_at).toBeInstanceOf(Date);
      expect(typeof member.is_active).toBe('boolean');
      expect(typeof member.total_attendances).toBe('number');
      expect(member.total_attendances).toBe(0); // No attendance records yet
      expect(member.current_fee_status).toBeNull(); // No fee records yet
    });
  });

  it('should include current month fee status', async () => {
    // Create test member
    const [member] = await db.insert(membersTable)
      .values(testMember1)
      .returning()
      .execute();

    // Create current month fee record
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    await db.insert(monthlyFeesTable)
      .values({
        member_id: member.id,
        fee_month: currentMonth,
        amount: '50000.00',
        status: 'PAID',
      })
      .execute();

    const result = await getMembers();

    expect(result).toHaveLength(1);
    expect(result[0].current_fee_status).toBe('PAID');
  });

  it('should include total attendance count', async () => {
    // Create test member
    const [member] = await db.insert(membersTable)
      .values(testMember1)
      .returning()
      .execute();

    // Create attendance records
    await db.insert(attendanceTable)
      .values([
        {
          member_id: member.id,
          training_date: new Date('2024-01-01'),
          recorded_by: 'Coach A',
        },
        {
          member_id: member.id,
          training_date: new Date('2024-01-08'),
          recorded_by: 'Coach A',
        },
        {
          member_id: member.id,
          training_date: new Date('2024-01-15'),
          recorded_by: 'Coach B',
        },
      ])
      .execute();

    const result = await getMembers();

    expect(result).toHaveLength(1);
    expect(result[0].total_attendances).toBe(3);
  });

  it('should filter by name', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { name: 'Alice' }; // Should only match 'Alice Smith'
    const result = await getMembers(filter);

    expect(result).toHaveLength(1);
    expect(result[0].full_name).toBe('Alice Smith');
  });

  it('should filter by partial name match', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { name: 'Jo' }; // Should match 'John Doe' and 'Mike Johnson'
    const result = await getMembers(filter);

    expect(result).toHaveLength(2);
    expect(result.map(m => m.full_name)).toContain('John Doe');
    expect(result.map(m => m.full_name)).toContain('Mike Johnson');
  });

  it('should filter by school', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { school: 'SMA' };
    const result = await getMembers(filter);

    expect(result).toHaveLength(2);
    expect(result[0].school_class).toContain('SMA');
    expect(result[1].school_class).toContain('SMA');
  });

  it('should filter by active status', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { is_active: true };
    const result = await getMembers(filter);

    expect(result).toHaveLength(2);
    result.forEach(member => {
      expect(member.is_active).toBe(true);
    });
  });

  it('should filter by inactive status', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { is_active: false };
    const result = await getMembers(filter);

    expect(result).toHaveLength(1);
    expect(result[0].is_active).toBe(false);
    expect(result[0].full_name).toBe('Alice Smith');
  });

  it('should apply multiple filters', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { 
      school: 'SMA',
      is_active: true 
    };
    const result = await getMembers(filter);

    expect(result).toHaveLength(2);
    result.forEach(member => {
      expect(member.is_active).toBe(true);
      expect(member.school_class).toContain('SMA');
    });
  });

  it('should return empty array when no members match filters', async () => {
    // Create test members
    await db.insert(membersTable)
      .values([testMember1, testMember2, testMember3])
      .execute();

    const filter: MemberFilter = { name: 'NonexistentName' };
    const result = await getMembers(filter);

    expect(result).toEqual([]);
  });

  it('should handle complex scenario with fees and attendance', async () => {
    // Create test members
    const members = await db.insert(membersTable)
      .values([testMember1, testMember2])
      .returning()
      .execute();

    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    // Create fee for first member
    await db.insert(monthlyFeesTable)
      .values({
        member_id: members[0].id,
        fee_month: currentMonth,
        amount: '50000.00',
        status: 'PENDING',
      })
      .execute();

    // Create attendance for both members
    await db.insert(attendanceTable)
      .values([
        {
          member_id: members[0].id,
          training_date: new Date('2024-01-01'),
          recorded_by: 'Coach A',
        },
        {
          member_id: members[1].id,
          training_date: new Date('2024-01-01'),
          recorded_by: 'Coach A',
        },
        {
          member_id: members[1].id,
          training_date: new Date('2024-01-08'),
          recorded_by: 'Coach A',
        },
      ])
      .execute();

    const result = await getMembers();

    expect(result).toHaveLength(2);
    
    // Find members by name for verification
    const johnDoe = result.find(m => m.full_name === 'John Doe');
    const aliceSmith = result.find(m => m.full_name === 'Alice Smith');

    expect(johnDoe).toBeDefined();
    expect(aliceSmith).toBeDefined();

    // Check John Doe's data
    expect(johnDoe!.current_fee_status).toBe('PENDING');
    expect(johnDoe!.total_attendances).toBe(1);

    // Check Alice Smith's data
    expect(aliceSmith!.current_fee_status).toBeNull(); // No fee record
    expect(aliceSmith!.total_attendances).toBe(2);
  });

  it('should return members ordered by creation date descending', async () => {
    // Create members with different timestamps
    const [member1] = await db.insert(membersTable)
      .values({ ...testMember1, created_at: new Date('2024-01-01') })
      .returning()
      .execute();

    const [member2] = await db.insert(membersTable)
      .values({ ...testMember2, created_at: new Date('2024-01-03') })
      .returning()
      .execute();

    const [member3] = await db.insert(membersTable)
      .values({ ...testMember3, created_at: new Date('2024-01-02') })
      .returning()
      .execute();

    const result = await getMembers();

    expect(result).toHaveLength(3);
    // Should be ordered by creation date descending
    expect(result[0].full_name).toBe('Alice Smith'); // 2024-01-03
    expect(result[1].full_name).toBe('Mike Johnson'); // 2024-01-02
    expect(result[2].full_name).toBe('John Doe'); // 2024-01-01
  });
});