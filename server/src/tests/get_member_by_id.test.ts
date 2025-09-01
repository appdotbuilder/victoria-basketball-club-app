import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable } from '../db/schema';
import { getMemberById } from '../handlers/get_member_by_id';

// Test member data
const testMemberData = {
  member_number: 'MBR-2024-001',
  qr_code: 'QR123456789',
  full_name: 'John Doe',
  birth_date: new Date('2010-05-15'),
  school_class: '5th Grade - SDN 01',
  home_address: 'Jl. Merdeka No. 123, Jakarta',
  parent_name: 'Jane Doe',
  parent_phone: '081234567890',
  medical_condition: 'No known allergies',
  photo_url: 'https://example.com/photo.jpg',
  is_active: true
};

describe('getMemberById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return member when ID exists', async () => {
    // Create test member
    const insertResult = await db.insert(membersTable)
      .values(testMemberData)
      .returning()
      .execute();

    const createdMember = insertResult[0];

    // Fetch member by ID
    const result = await getMemberById(createdMember.id);

    // Verify member data
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdMember.id);
    expect(result!.member_number).toEqual('MBR-2024-001');
    expect(result!.qr_code).toEqual('QR123456789');
    expect(result!.full_name).toEqual('John Doe');
    expect(result!.birth_date).toBeInstanceOf(Date);
    expect(result!.birth_date.toISOString().split('T')[0]).toEqual('2010-05-15');
    expect(result!.school_class).toEqual('5th Grade - SDN 01');
    expect(result!.home_address).toEqual('Jl. Merdeka No. 123, Jakarta');
    expect(result!.parent_name).toEqual('Jane Doe');
    expect(result!.parent_phone).toEqual('081234567890');
    expect(result!.medical_condition).toEqual('No known allergies');
    expect(result!.photo_url).toEqual('https://example.com/photo.jpg');
    expect(result!.is_active).toEqual(true);
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return null when ID does not exist', async () => {
    // Try to fetch non-existent member
    const result = await getMemberById(999999);

    expect(result).toBeNull();
  });

  it('should handle member with null optional fields', async () => {
    // Create member with minimal required data
    const minimalMemberData = {
      member_number: 'MBR-2024-002',
      qr_code: 'QR987654321',
      full_name: 'Jane Smith',
      birth_date: new Date('2012-08-20'),
      school_class: '3rd Grade - SDN 02',
      home_address: 'Jl. Sudirman No. 456, Jakarta',
      parent_name: 'John Smith',
      parent_phone: '081298765432',
      medical_condition: null, // Nullable field
      photo_url: null, // Nullable field
      is_active: true
    };

    const insertResult = await db.insert(membersTable)
      .values(minimalMemberData)
      .returning()
      .execute();

    const createdMember = insertResult[0];

    // Fetch member by ID
    const result = await getMemberById(createdMember.id);

    // Verify member data with null values
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdMember.id);
    expect(result!.full_name).toEqual('Jane Smith');
    expect(result!.medical_condition).toBeNull();
    expect(result!.photo_url).toBeNull();
    expect(result!.is_active).toEqual(true);
  });

  it('should handle member with inactive status', async () => {
    // Create inactive member
    const inactiveMemberData = {
      ...testMemberData,
      member_number: 'MBR-2024-003',
      qr_code: 'QR111222333',
      full_name: 'Inactive Member',
      is_active: false
    };

    const insertResult = await db.insert(membersTable)
      .values(inactiveMemberData)
      .returning()
      .execute();

    const createdMember = insertResult[0];

    // Fetch member by ID
    const result = await getMemberById(createdMember.id);

    // Verify inactive member is returned
    expect(result).not.toBeNull();
    expect(result!.full_name).toEqual('Inactive Member');
    expect(result!.is_active).toEqual(false);
  });

  it('should verify database query with correct member ID', async () => {
    // Create multiple test members
    const member1Data = { ...testMemberData, member_number: 'MBR-001', qr_code: 'QR001' };
    const member2Data = { ...testMemberData, member_number: 'MBR-002', qr_code: 'QR002', full_name: 'Different Member' };

    const insert1Result = await db.insert(membersTable)
      .values(member1Data)
      .returning()
      .execute();

    const insert2Result = await db.insert(membersTable)
      .values(member2Data)
      .returning()
      .execute();

    const member1 = insert1Result[0];
    const member2 = insert2Result[0];

    // Fetch specific member by ID
    const result = await getMemberById(member2.id);

    // Verify we got the correct member
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(member2.id);
    expect(result!.full_name).toEqual('Different Member');
    expect(result!.member_number).toEqual('MBR-002');
    
    // Ensure we didn't get the other member
    expect(result!.id).not.toEqual(member1.id);
    expect(result!.full_name).not.toEqual('John Doe');
  });
});