import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { getMemberFeeStatus } from '../handlers/get_member_fee_status';

describe('getMemberFeeStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should get all fee records for a member when no month specified', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values({
        member_number: 'M001',
        qr_code: 'QR001',
        full_name: 'Test Member',
        birth_date: new Date('2010-01-01'),
        school_class: '5th Grade',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        medical_condition: null,
        photo_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const memberId = memberResult[0].id;

    // Create multiple fee records
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: memberId,
          fee_month: '2024-01',
          amount: '50000.00',
          status: 'PAID',
          payment_date: new Date('2024-01-15')
        },
        {
          member_id: memberId,
          fee_month: '2024-02',
          amount: '50000.00',
          status: 'PENDING',
          payment_proof_url: 'https://example.com/proof.jpg'
        },
        {
          member_id: memberId,
          fee_month: '2024-03',
          amount: '50000.00',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await getMemberFeeStatus(memberId);

    // Should return all fees ordered by month descending
    expect(result).toHaveLength(3);
    expect(result[0].fee_month).toBe('2024-03');
    expect(result[1].fee_month).toBe('2024-02');
    expect(result[2].fee_month).toBe('2024-01');
    
    // Verify numeric conversion
    result.forEach(fee => {
      expect(typeof fee.amount).toBe('number');
      expect(fee.amount).toBe(50000);
    });

    // Verify status values
    expect(result[0].status).toBe('UNPAID');
    expect(result[1].status).toBe('PENDING');
    expect(result[2].status).toBe('PAID');
  });

  it('should get specific month fee when month is specified', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values({
        member_number: 'M002',
        qr_code: 'QR002',
        full_name: 'Test Member 2',
        birth_date: new Date('2010-01-01'),
        school_class: '5th Grade',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        medical_condition: null,
        photo_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const memberId = memberResult[0].id;

    // Create multiple fee records
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: memberId,
          fee_month: '2024-01',
          amount: '50000.00',
          status: 'PAID'
        },
        {
          member_id: memberId,
          fee_month: '2024-02',
          amount: '60000.00',
          status: 'PENDING'
        }
      ])
      .execute();

    const result = await getMemberFeeStatus(memberId, '2024-02');

    // Should return only the specified month
    expect(result).toHaveLength(1);
    expect(result[0].fee_month).toBe('2024-02');
    expect(result[0].amount).toBe(60000);
    expect(result[0].status).toBe('PENDING');
  });

  it('should return empty array when member has no fee records', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values({
        member_number: 'M003',
        qr_code: 'QR003',
        full_name: 'Test Member 3',
        birth_date: new Date('2010-01-01'),
        school_class: '5th Grade',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        medical_condition: null,
        photo_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const memberId = memberResult[0].id;

    const result = await getMemberFeeStatus(memberId);

    expect(result).toHaveLength(0);
  });

  it('should return empty array when specified month does not exist', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values({
        member_number: 'M004',
        qr_code: 'QR004',
        full_name: 'Test Member 4',
        birth_date: new Date('2010-01-01'),
        school_class: '5th Grade',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        medical_condition: null,
        photo_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const memberId = memberResult[0].id;

    // Create fee for different month
    await db.insert(monthlyFeesTable)
      .values({
        member_id: memberId,
        fee_month: '2024-01',
        amount: '50000.00',
        status: 'PAID'
      })
      .execute();

    const result = await getMemberFeeStatus(memberId, '2024-12');

    expect(result).toHaveLength(0);
  });

  it('should limit to 12 records when no month specified', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values({
        member_number: 'M005',
        qr_code: 'QR005',
        full_name: 'Test Member 5',
        birth_date: new Date('2010-01-01'),
        school_class: '5th Grade',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        medical_condition: null,
        photo_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const memberId = memberResult[0].id;

    // Create 15 fee records
    const feeData = [];
    for (let i = 1; i <= 15; i++) {
      const month = i.toString().padStart(2, '0');
      feeData.push({
        member_id: memberId,
        fee_month: `2024-${month}`,
        amount: '50000.00',
        status: 'PAID' as const
      });
    }

    await db.insert(monthlyFeesTable)
      .values(feeData)
      .execute();

    const result = await getMemberFeeStatus(memberId);

    // Should return only 12 most recent records
    expect(result).toHaveLength(12);
    
    // Verify they are in descending order (most recent first)
    expect(result[0].fee_month).toBe('2024-15');
    expect(result[11].fee_month).toBe('2024-04');
  });

  it('should handle different fee amounts and statuses correctly', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values({
        member_number: 'M006',
        qr_code: 'QR006',
        full_name: 'Test Member 6',
        birth_date: new Date('2010-01-01'),
        school_class: '5th Grade',
        home_address: 'Test Address',
        parent_name: 'Test Parent',
        parent_phone: '1234567890',
        medical_condition: null,
        photo_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const memberId = memberResult[0].id;

    // Create fees with different amounts and statuses
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: memberId,
          fee_month: '2024-01',
          amount: '75000.50',
          status: 'PAID',
          payment_date: new Date('2024-01-15'),
          payment_proof_url: 'https://example.com/proof1.jpg'
        },
        {
          member_id: memberId,
          fee_month: '2024-02',
          amount: '60000.00',
          status: 'PENDING',
          payment_proof_url: 'https://example.com/proof2.jpg'
        },
        {
          member_id: memberId,
          fee_month: '2024-03',
          amount: '50000.25',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await getMemberFeeStatus(memberId);

    expect(result).toHaveLength(3);

    // Check first record (2024-03)
    expect(result[0].amount).toBe(50000.25);
    expect(result[0].status).toBe('UNPAID');
    expect(result[0].payment_date).toBeNull();
    expect(result[0].payment_proof_url).toBeNull();

    // Check second record (2024-02)
    expect(result[1].amount).toBe(60000);
    expect(result[1].status).toBe('PENDING');
    expect(result[1].payment_proof_url).toBe('https://example.com/proof2.jpg');

    // Check third record (2024-01)
    expect(result[2].amount).toBe(75000.5);
    expect(result[2].status).toBe('PAID');
    expect(result[2].payment_date).toBeInstanceOf(Date);
    expect(result[2].payment_proof_url).toBe('https://example.com/proof1.jpg');
  });
});