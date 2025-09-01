import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { type CreateMonthlyFee } from '../schema';
import { createMonthlyFee } from '../handlers/create_monthly_fee';
import { eq, and } from 'drizzle-orm';

// Test input data
const testInput: CreateMonthlyFee = {
  member_id: 1,
  fee_month: '2024-01',
  amount: 150000
};

const testMemberData = {
  member_number: 'M001',
  qr_code: 'QR001',
  full_name: 'John Doe',
  birth_date: new Date('2010-01-01'),
  school_class: 'SD Kelas 6',
  home_address: 'Jl. Test No. 1',
  parent_name: 'Jane Doe',
  parent_phone: '081234567890',
  medical_condition: null,
  photo_url: null,
  is_active: true
};

describe('createMonthlyFee', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a monthly fee successfully', async () => {
    // Create test member first
    const memberResult = await db.insert(membersTable)
      .values(testMemberData)
      .returning()
      .execute();
    
    const memberId = memberResult[0].id;
    
    const feeInput = { ...testInput, member_id: memberId };
    const result = await createMonthlyFee(feeInput);

    // Validate returned data
    expect(result.member_id).toEqual(memberId);
    expect(result.fee_month).toEqual('2024-01');
    expect(result.amount).toEqual(150000);
    expect(typeof result.amount).toEqual('number');
    expect(result.status).toEqual('UNPAID');
    expect(result.payment_proof_url).toBeNull();
    expect(result.payment_date).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save monthly fee to database correctly', async () => {
    // Create test member first
    const memberResult = await db.insert(membersTable)
      .values(testMemberData)
      .returning()
      .execute();
    
    const memberId = memberResult[0].id;
    
    const feeInput = { ...testInput, member_id: memberId };
    const result = await createMonthlyFee(feeInput);

    // Query database to verify
    const savedFees = await db.select()
      .from(monthlyFeesTable)
      .where(eq(monthlyFeesTable.id, result.id))
      .execute();

    expect(savedFees).toHaveLength(1);
    expect(savedFees[0].member_id).toEqual(memberId);
    expect(savedFees[0].fee_month).toEqual('2024-01');
    expect(parseFloat(savedFees[0].amount)).toEqual(150000);
    expect(savedFees[0].status).toEqual('UNPAID');
    expect(savedFees[0].payment_proof_url).toBeNull();
    expect(savedFees[0].payment_date).toBeNull();
    expect(savedFees[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when member does not exist', async () => {
    const feeInput = { ...testInput, member_id: 999 };

    await expect(createMonthlyFee(feeInput)).rejects.toThrow(/member not found/i);
  });

  it('should throw error when member is not active', async () => {
    // Create inactive member
    const inactiveMemberData = { ...testMemberData, is_active: false };
    const memberResult = await db.insert(membersTable)
      .values(inactiveMemberData)
      .returning()
      .execute();
    
    const memberId = memberResult[0].id;
    
    const feeInput = { ...testInput, member_id: memberId };

    await expect(createMonthlyFee(feeInput)).rejects.toThrow(/member is not active/i);
  });

  it('should throw error when fee for same month already exists', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values(testMemberData)
      .returning()
      .execute();
    
    const memberId = memberResult[0].id;
    
    // Create first fee
    const feeInput = { ...testInput, member_id: memberId };
    await createMonthlyFee(feeInput);

    // Try to create duplicate fee for same month
    await expect(createMonthlyFee(feeInput)).rejects.toThrow(/monthly fee for 2024-01 already exists/i);
  });

  it('should allow creating fees for different months for same member', async () => {
    // Create test member
    const memberResult = await db.insert(membersTable)
      .values(testMemberData)
      .returning()
      .execute();
    
    const memberId = memberResult[0].id;
    
    // Create fee for January
    const feeInput1 = { ...testInput, member_id: memberId, fee_month: '2024-01' };
    const result1 = await createMonthlyFee(feeInput1);

    // Create fee for February
    const feeInput2 = { ...testInput, member_id: memberId, fee_month: '2024-02' };
    const result2 = await createMonthlyFee(feeInput2);

    expect(result1.fee_month).toEqual('2024-01');
    expect(result2.fee_month).toEqual('2024-02');
    expect(result1.member_id).toEqual(result2.member_id);

    // Verify both fees exist in database
    const allFees = await db.select()
      .from(monthlyFeesTable)
      .where(eq(monthlyFeesTable.member_id, memberId))
      .execute();

    expect(allFees).toHaveLength(2);
  });

  it('should allow creating fees for same month for different members', async () => {
    // Create first member
    const member1Data = { ...testMemberData, member_number: 'M001', qr_code: 'QR001' };
    const member1Result = await db.insert(membersTable)
      .values(member1Data)
      .returning()
      .execute();
    
    // Create second member
    const member2Data = { ...testMemberData, member_number: 'M002', qr_code: 'QR002' };
    const member2Result = await db.insert(membersTable)
      .values(member2Data)
      .returning()
      .execute();
    
    const member1Id = member1Result[0].id;
    const member2Id = member2Result[0].id;
    
    // Create fee for same month but different members
    const feeInput1 = { ...testInput, member_id: member1Id };
    const feeInput2 = { ...testInput, member_id: member2Id };
    
    const result1 = await createMonthlyFee(feeInput1);
    const result2 = await createMonthlyFee(feeInput2);

    expect(result1.member_id).toEqual(member1Id);
    expect(result2.member_id).toEqual(member2Id);
    expect(result1.fee_month).toEqual(result2.fee_month);

    // Verify both fees exist in database
    const allFees = await db.select()
      .from(monthlyFeesTable)
      .where(eq(monthlyFeesTable.fee_month, '2024-01'))
      .execute();

    expect(allFees).toHaveLength(2);
  });
});