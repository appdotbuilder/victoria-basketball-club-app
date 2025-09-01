import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { validateQRCode } from '../handlers/validate_qr_code';

// Test data
const testMember = {
  member_number: 'MEM001',
  qr_code: 'QR123456789',
  full_name: 'John Doe',
  birth_date: new Date('2000-01-01'),
  school_class: '12 IPA 1',
  home_address: 'Jl. Test No. 123',
  parent_name: 'Jane Doe',
  parent_phone: '081234567890',
  medical_condition: null,
  photo_url: null,
  is_active: true
};

const inactiveMember = {
  member_number: 'MEM002',
  qr_code: 'QR987654321',
  full_name: 'Jane Smith',
  birth_date: new Date('2001-01-01'),
  school_class: '11 IPA 2',
  home_address: 'Jl. Test No. 456',
  parent_name: 'John Smith',
  parent_phone: '081234567891',
  medical_condition: 'Asthma',
  photo_url: 'https://example.com/photo.jpg',
  is_active: false
};

describe('validateQRCode', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return invalid for non-existent QR code', async () => {
    const result = await validateQRCode('INVALID_QR');

    expect(result.is_valid).toBe(false);
    expect(result.member).toBeNull();
    expect(result.current_fee_status).toBeNull();
    expect(result.message).toBe('QR Code tidak ditemukan');
  });

  it('should return invalid for inactive member', async () => {
    // Create inactive member
    const insertedMembers = await db.insert(membersTable)
      .values(inactiveMember)
      .returning()
      .execute();

    const result = await validateQRCode('QR987654321');

    expect(result.is_valid).toBe(false);
    expect(result.member).not.toBeNull();
    expect(result.member?.id).toBe(insertedMembers[0].id);
    expect(result.member?.is_active).toBe(false);
    expect(result.current_fee_status).toBeNull();
    expect(result.message).toBe('Member tidak aktif');
  });

  it('should return valid for active member without current month fee', async () => {
    // Create active member
    const insertedMembers = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    const result = await validateQRCode('QR123456789');

    expect(result.is_valid).toBe(true);
    expect(result.member).not.toBeNull();
    expect(result.member?.id).toBe(insertedMembers[0].id);
    expect(result.member?.full_name).toBe('John Doe');
    expect(result.member?.is_active).toBe(true);
    expect(result.member?.birth_date).toBeInstanceOf(Date);
    expect(result.member?.created_at).toBeInstanceOf(Date);
    expect(result.current_fee_status).toBeNull();
    expect(result.message).toBe('QR Code valid');
  });

  it('should return valid for active member with unpaid current month fee', async () => {
    // Create active member
    const insertedMembers = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    const memberId = insertedMembers[0].id;

    // Create current month fee (unpaid)
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    await db.insert(monthlyFeesTable)
      .values({
        member_id: memberId,
        fee_month: currentMonth,
        amount: '150000', // Convert to string for numeric column
        status: 'UNPAID'
      })
      .execute();

    const result = await validateQRCode('QR123456789');

    expect(result.is_valid).toBe(true);
    expect(result.member).not.toBeNull();
    expect(result.member?.id).toBe(memberId);
    expect(result.current_fee_status).toBe('UNPAID');
    expect(result.message).toBe('QR Code valid');
  });

  it('should return valid for active member with paid current month fee', async () => {
    // Create active member
    const insertedMembers = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    const memberId = insertedMembers[0].id;

    // Create current month fee (paid)
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    await db.insert(monthlyFeesTable)
      .values({
        member_id: memberId,
        fee_month: currentMonth,
        amount: '150000', // Convert to string for numeric column
        status: 'PAID',
        payment_date: new Date()
      })
      .execute();

    const result = await validateQRCode('QR123456789');

    expect(result.is_valid).toBe(true);
    expect(result.member).not.toBeNull();
    expect(result.member?.id).toBe(memberId);
    expect(result.current_fee_status).toBe('PAID');
    expect(result.message).toBe('QR Code valid');
  });

  it('should return valid for active member with pending current month fee', async () => {
    // Create active member
    const insertedMembers = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    const memberId = insertedMembers[0].id;

    // Create current month fee (pending)
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    await db.insert(monthlyFeesTable)
      .values({
        member_id: memberId,
        fee_month: currentMonth,
        amount: '150000', // Convert to string for numeric column
        status: 'PENDING',
        payment_proof_url: 'https://example.com/proof.jpg'
      })
      .execute();

    const result = await validateQRCode('QR123456789');

    expect(result.is_valid).toBe(true);
    expect(result.member).not.toBeNull();
    expect(result.member?.id).toBe(memberId);
    expect(result.current_fee_status).toBe('PENDING');
    expect(result.message).toBe('QR Code valid');
  });

  it('should handle member with medical condition and photo', async () => {
    // Create member with all optional fields
    const memberWithOptionals = {
      ...testMember,
      qr_code: 'QR555666777',
      medical_condition: 'Diabetes',
      photo_url: 'https://example.com/member.jpg'
    };

    const insertedMembers = await db.insert(membersTable)
      .values(memberWithOptionals)
      .returning()
      .execute();

    const result = await validateQRCode('QR555666777');

    expect(result.is_valid).toBe(true);
    expect(result.member).not.toBeNull();
    expect(result.member?.medical_condition).toBe('Diabetes');
    expect(result.member?.photo_url).toBe('https://example.com/member.jpg');
    expect(result.message).toBe('QR Code valid');
  });

  it('should ignore fees from previous months', async () => {
    // Create active member
    const insertedMembers = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();

    const memberId = insertedMembers[0].id;

    // Create previous month fee (paid)
    const previousDate = new Date();
    previousDate.setMonth(previousDate.getMonth() - 1);
    const previousMonth = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`;

    await db.insert(monthlyFeesTable)
      .values({
        member_id: memberId,
        fee_month: previousMonth,
        amount: '150000', // Convert to string for numeric column
        status: 'PAID',
        payment_date: new Date()
      })
      .execute();

    const result = await validateQRCode('QR123456789');

    expect(result.is_valid).toBe(true);
    expect(result.member).not.toBeNull();
    // Should not return previous month fee status
    expect(result.current_fee_status).toBeNull();
    expect(result.message).toBe('QR Code valid');
  });
});