import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable } from '../db/schema';
import { type MemberRegistration } from '../schema';
import { registerMember } from '../handlers/register_member';
import { eq, like } from 'drizzle-orm';

// Complete test input with all required fields
const testInput: MemberRegistration = {
  full_name: 'Ahmad Suharto',
  birth_date: new Date('2010-05-15'),
  school_class: 'SMP Negeri 1 - Kelas 8A',
  home_address: 'Jl. Merdeka No. 123, Jakarta Pusat',
  parent_name: 'Budi Suharto',
  parent_phone: '081234567890',
  medical_condition: 'Asma ringan',
  photo_url: 'https://example.com/photos/ahmad.jpg'
};

// Test input with nullable fields set to null
const minimalTestInput: MemberRegistration = {
  full_name: 'Sari Dewi',
  birth_date: new Date('2011-08-20'),
  school_class: 'SD Harapan - Kelas 6B',
  home_address: 'Jl. Kebayoran No. 456, Jakarta Selatan',
  parent_name: 'Dewi Sari',
  parent_phone: '087654321098',
  medical_condition: null,
  photo_url: null
};

describe('registerMember', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should register a new member with all required fields', async () => {
    const result = await registerMember(testInput);

    // Verify basic field mapping
    expect(result.full_name).toEqual('Ahmad Suharto');
    expect(result.birth_date).toEqual(testInput.birth_date);
    expect(result.school_class).toEqual(testInput.school_class);
    expect(result.home_address).toEqual(testInput.home_address);
    expect(result.parent_name).toEqual(testInput.parent_name);
    expect(result.parent_phone).toEqual(testInput.parent_phone);
    expect(result.medical_condition).toEqual('Asma ringan');
    expect(result.photo_url).toEqual('https://example.com/photos/ahmad.jpg');

    // Verify generated fields
    expect(result.id).toBeDefined();
    expect(result.member_number).toBeDefined();
    expect(result.qr_code).toBeDefined();
    expect(result.is_active).toBe(true);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should generate unique member number in correct format', async () => {
    const result = await registerMember(testInput);
    const currentYear = new Date().getFullYear();
    
    // Check member number format: VBC{YEAR}{INCREMENT}
    expect(result.member_number).toMatch(new RegExp(`^VBC${currentYear}\\d{3}$`));
    expect(result.member_number).toEqual(`VBC${currentYear}001`);
  });

  it('should generate unique QR code', async () => {
    const result = await registerMember(testInput);
    
    // QR code should start with QR_ and include member number
    expect(result.qr_code).toMatch(/^QR_VBC\d{7}_\d+$/);
    expect(result.qr_code).toContain(result.member_number);
  });

  it('should increment member number for consecutive registrations', async () => {
    const currentYear = new Date().getFullYear();
    
    // Register first member
    const member1 = await registerMember(testInput);
    expect(member1.member_number).toEqual(`VBC${currentYear}001`);
    
    // Register second member
    const member2 = await registerMember(minimalTestInput);
    expect(member2.member_number).toEqual(`VBC${currentYear}002`);
    
    // Register third member
    const member3Input: MemberRegistration = {
      ...testInput,
      full_name: 'Member Ketiga',
      parent_phone: '081111111111'
    };
    const member3 = await registerMember(member3Input);
    expect(member3.member_number).toEqual(`VBC${currentYear}003`);
  });

  it('should handle nullable fields correctly', async () => {
    const result = await registerMember(minimalTestInput);

    expect(result.full_name).toEqual('Sari Dewi');
    expect(result.medical_condition).toBeNull();
    expect(result.photo_url).toBeNull();
    expect(result.is_active).toBe(true);
  });

  it('should save member to database correctly', async () => {
    const result = await registerMember(testInput);

    // Query database to verify member was saved
    const savedMembers = await db.select()
      .from(membersTable)
      .where(eq(membersTable.id, result.id))
      .execute();

    expect(savedMembers).toHaveLength(1);
    
    const savedMember = savedMembers[0];
    expect(savedMember.full_name).toEqual('Ahmad Suharto');
    expect(savedMember.member_number).toEqual(result.member_number);
    expect(savedMember.qr_code).toEqual(result.qr_code);
    expect(savedMember.is_active).toBe(true);
    expect(savedMember.created_at).toBeInstanceOf(Date);
  });

  it('should handle member number generation across different years', async () => {
    const currentYear = new Date().getFullYear();
    
    // Register a member
    const member1 = await registerMember(testInput);
    expect(member1.member_number).toEqual(`VBC${currentYear}001`);
    
    // Manually insert a member with next year's number to simulate year rollover
    const nextYear = currentYear + 1;
    const nextYearMemberNumber = `VBC${nextYear}001`;
    
    await db.insert(membersTable).values({
      member_number: nextYearMemberNumber,
      qr_code: `QR_${nextYearMemberNumber}_test`,
      full_name: 'Test Future Member',
      birth_date: new Date('2010-01-01'),
      school_class: 'Test Class',
      home_address: 'Test Address',
      parent_name: 'Test Parent',
      parent_phone: '081234567890',
      medical_condition: null,
      photo_url: null,
      is_active: true
    }).execute();
    
    // Register another member in current year - should still be 002
    const member2 = await registerMember(minimalTestInput);
    expect(member2.member_number).toEqual(`VBC${currentYear}002`);
  });

  it('should ensure member_number uniqueness', async () => {
    const result1 = await registerMember(testInput);
    const result2 = await registerMember(minimalTestInput);

    expect(result1.member_number).not.toEqual(result2.member_number);
    
    // Verify both exist in database
    const allMembers = await db.select()
      .from(membersTable)
      .execute();
    
    expect(allMembers).toHaveLength(2);
    
    const memberNumbers = allMembers.map(m => m.member_number);
    expect(new Set(memberNumbers).size).toBe(2); // All unique
  });

  it('should ensure qr_code uniqueness', async () => {
    const result1 = await registerMember(testInput);
    const result2 = await registerMember(minimalTestInput);

    expect(result1.qr_code).not.toEqual(result2.qr_code);
    
    // Verify both QR codes exist in database
    const allMembers = await db.select()
      .from(membersTable)
      .execute();
    
    const qrCodes = allMembers.map(m => m.qr_code);
    expect(new Set(qrCodes).size).toBe(2); // All unique
  });

  it('should handle date fields correctly', async () => {
    const specificDate = new Date('2009-12-31');
    const inputWithSpecificDate: MemberRegistration = {
      ...testInput,
      birth_date: specificDate
    };

    const result = await registerMember(inputWithSpecificDate);

    expect(result.birth_date).toEqual(specificDate);
    expect(result.created_at).toBeInstanceOf(Date);
    
    // Verify created_at is recent (within last minute)
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    expect(result.created_at.getTime()).toBeGreaterThan(oneMinuteAgo.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(now.getTime());
  });
});