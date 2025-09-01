import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { type FeeReportFilter, type CreateMonthlyFee } from '../schema';
import { getMonthlyFees } from '../handlers/get_monthly_fees';
import { eq } from 'drizzle-orm';

// Test data
const testMember = {
  member_number: 'M001',
  qr_code: 'QR001',
  full_name: 'Test Member',
  birth_date: new Date('2010-01-15'),
  school_class: 'SMP Negeri 1',
  home_address: 'Jl. Test No. 123',
  parent_name: 'Test Parent',
  parent_phone: '081234567890',
  medical_condition: null,
  photo_url: null,
  is_active: true
};

const testMember2 = {
  member_number: 'M002',
  qr_code: 'QR002',
  full_name: 'Test Member 2',
  birth_date: new Date('2011-03-20'),
  school_class: 'SMP Negeri 2',
  home_address: 'Jl. Test No. 456',
  parent_name: 'Test Parent 2',
  parent_phone: '081234567891',
  medical_condition: 'Asthma',
  photo_url: 'https://example.com/photo2.jpg',
  is_active: true
};

describe('getMonthlyFees', () => {
  let memberId1: number;
  let memberId2: number;

  beforeEach(async () => {
    await createDB();

    // Create test members
    const memberResult1 = await db.insert(membersTable)
      .values(testMember)
      .returning()
      .execute();
    memberId1 = memberResult1[0].id;

    const memberResult2 = await db.insert(membersTable)
      .values(testMember2)
      .returning()
      .execute();
    memberId2 = memberResult2[0].id;

    // Create test monthly fees
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: memberId1,
          fee_month: '2024-01',
          amount: '50000.00', // Convert to string for numeric column
          status: 'PAID',
          payment_proof_url: 'https://example.com/proof1.jpg',
          payment_date: new Date('2024-01-10')
        },
        {
          member_id: memberId1,
          fee_month: '2024-02',
          amount: '50000.00',
          status: 'UNPAID',
          payment_proof_url: null,
          payment_date: null
        },
        {
          member_id: memberId2,
          fee_month: '2024-01',
          amount: '45000.00',
          status: 'PENDING',
          payment_proof_url: 'https://example.com/proof2.jpg',
          payment_date: null
        },
        {
          member_id: memberId2,
          fee_month: '2024-02',
          amount: '45000.00',
          status: 'PAID',
          payment_proof_url: 'https://example.com/proof3.jpg',
          payment_date: new Date('2024-02-15')
        }
      ])
      .execute();
  });

  afterEach(resetDB);

  it('should fetch all monthly fees when no filter provided', async () => {
    const result = await getMonthlyFees();

    expect(result).toHaveLength(4);
    
    // Check that numeric conversion is working
    result.forEach(fee => {
      expect(typeof fee.amount).toBe('number');
      expect(fee.amount).toBeGreaterThan(0);
    });

    // Verify all fees are present
    const amounts = result.map(f => f.amount).sort();
    expect(amounts).toEqual([45000, 45000, 50000, 50000]);
  });

  it('should filter by member_id correctly', async () => {
    const filter: FeeReportFilter = {
      member_id: memberId1
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(2);
    result.forEach(fee => {
      expect(fee.member_id).toBe(memberId1);
      expect(fee.amount).toBe(50000);
    });

    // Check specific months
    const months = result.map(f => f.fee_month).sort();
    expect(months).toEqual(['2024-01', '2024-02']);
  });

  it('should filter by fee_month correctly', async () => {
    const filter: FeeReportFilter = {
      fee_month: '2024-01'
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(2);
    result.forEach(fee => {
      expect(fee.fee_month).toBe('2024-01');
    });

    // Check both members are present
    const memberIds = result.map(f => f.member_id).sort();
    expect(memberIds).toEqual([memberId1, memberId2]);
  });

  it('should filter by status correctly', async () => {
    const filter: FeeReportFilter = {
      status: 'PAID'
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(2);
    result.forEach(fee => {
      expect(fee.status).toBe('PAID');
      expect(fee.payment_date).toBeInstanceOf(Date);
      expect(fee.payment_proof_url).toBeTruthy();
    });
  });

  it('should filter by multiple conditions', async () => {
    const filter: FeeReportFilter = {
      member_id: memberId1,
      status: 'UNPAID'
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(1);
    expect(result[0].member_id).toBe(memberId1);
    expect(result[0].status).toBe('UNPAID');
    expect(result[0].fee_month).toBe('2024-02');
    expect(result[0].payment_date).toBeNull();
    expect(result[0].payment_proof_url).toBeNull();
  });

  it('should return empty array when no fees match filter', async () => {
    const filter: FeeReportFilter = {
      fee_month: '2024-12' // Non-existent month
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(0);
  });

  it('should handle PENDING status filter', async () => {
    const filter: FeeReportFilter = {
      status: 'PENDING'
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('PENDING');
    expect(result[0].member_id).toBe(memberId2);
    expect(result[0].payment_date).toBeNull();
    expect(result[0].payment_proof_url).toBeTruthy();
  });

  it('should validate database record creation and retrieval', async () => {
    // Create a specific fee to test
    await db.insert(monthlyFeesTable)
      .values({
        member_id: memberId1,
        fee_month: '2024-03',
        amount: '60000.50', // Test decimal amount
        status: 'PAID',
        payment_proof_url: 'https://example.com/proof-test.jpg',
        payment_date: new Date('2024-03-05')
      })
      .execute();

    const filter: FeeReportFilter = {
      member_id: memberId1,
      fee_month: '2024-03'
    };

    const result = await getMonthlyFees(filter);

    expect(result).toHaveLength(1);
    expect(result[0].amount).toBe(60000.5);
    expect(result[0].fee_month).toBe('2024-03');
    expect(result[0].status).toBe('PAID');
    expect(result[0].created_at).toBeInstanceOf(Date);

    // Verify the fee was actually saved to database
    const dbFees = await db.select()
      .from(monthlyFeesTable)
      .where(eq(monthlyFeesTable.fee_month, '2024-03'))
      .execute();

    expect(dbFees).toHaveLength(1);
    expect(parseFloat(dbFees[0].amount)).toBe(60000.5);
  });
});