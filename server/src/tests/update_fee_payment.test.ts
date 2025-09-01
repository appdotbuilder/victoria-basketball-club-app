import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { type UpdateFeePayment } from '../schema';
import { updateFeePayment } from '../handlers/update_fee_payment';
import { eq } from 'drizzle-orm';

// Helper function to create test member
const createTestMember = async () => {
  const memberResult = await db.insert(membersTable)
    .values({
      member_number: 'M001',
      qr_code: 'QR001',
      full_name: 'Test Member',
      birth_date: new Date('2010-01-01'),
      school_class: 'SD 5A',
      home_address: 'Test Address',
      parent_name: 'Test Parent',
      parent_phone: '081234567890',
      medical_condition: null,
      photo_url: null,
      is_active: true
    })
    .returning()
    .execute();
  
  return memberResult[0];
};

// Helper function to create test fee
const createTestFee = async (memberId: number) => {
  const feeResult = await db.insert(monthlyFeesTable)
    .values({
      member_id: memberId,
      fee_month: '2024-01',
      amount: '100000', // Store as string for numeric column
      status: 'UNPAID',
      payment_proof_url: null,
      payment_date: null
    })
    .returning()
    .execute();
  
  return feeResult[0];
};

describe('updateFeePayment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update fee status to PAID with current date when no payment_date provided', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PAID',
      payment_proof_url: 'https://example.com/proof.jpg',
      // payment_date not provided - should auto-set to current timestamp
    };

    const beforeUpdate = new Date();
    const result = await updateFeePayment(input);
    const afterUpdate = new Date();

    // Verify result
    expect(result.id).toBe(fee.id);
    expect(result.status).toBe('PAID');
    expect(result.payment_proof_url).toBe('https://example.com/proof.jpg');
    expect(result.payment_date).toBeInstanceOf(Date);
    expect(result.payment_date!.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
    expect(result.payment_date!.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
    expect(typeof result.amount).toBe('number');
    expect(result.amount).toBe(100000);
  });

  it('should update fee status to PAID with provided payment_date', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const customPaymentDate = new Date('2024-01-15T10:30:00Z');
    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PAID',
      payment_proof_url: 'https://example.com/proof.jpg',
      payment_date: customPaymentDate
    };

    const result = await updateFeePayment(input);

    // Verify result
    expect(result.status).toBe('PAID');
    expect(result.payment_date).toEqual(customPaymentDate);
    expect(result.payment_proof_url).toBe('https://example.com/proof.jpg');
  });

  it('should update fee status to PENDING and keep payment_date if provided', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const pendingDate = new Date('2024-01-10T09:00:00Z');
    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PENDING',
      payment_proof_url: 'https://example.com/pending-proof.jpg',
      payment_date: pendingDate
    };

    const result = await updateFeePayment(input);

    // Verify result
    expect(result.status).toBe('PENDING');
    expect(result.payment_date).toEqual(pendingDate);
    expect(result.payment_proof_url).toBe('https://example.com/pending-proof.jpg');
  });

  it('should update fee status to PENDING and set payment_date to null when not provided', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PENDING',
      payment_proof_url: 'https://example.com/pending-proof.jpg',
      // payment_date not provided - should be null for PENDING
    };

    const result = await updateFeePayment(input);

    // Verify result
    expect(result.status).toBe('PENDING');
    expect(result.payment_date).toBeNull();
    expect(result.payment_proof_url).toBe('https://example.com/pending-proof.jpg');
  });

  it('should update fee from PAID back to PENDING status', async () => {
    // Create test data with existing PAID status
    const member = await createTestMember();
    const fee = await createTestFee(member.id);
    
    // First update to PAID
    await db.update(monthlyFeesTable)
      .set({
        status: 'PAID',
        payment_date: new Date('2024-01-15'),
        payment_proof_url: 'https://example.com/old-proof.jpg'
      })
      .where(eq(monthlyFeesTable.id, fee.id))
      .execute();

    // Now update back to PENDING (e.g., if payment was disputed)
    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PENDING',
      payment_proof_url: 'https://example.com/updated-proof.jpg',
      payment_date: new Date('2024-01-16') // Keep track of when status was changed
    };

    const result = await updateFeePayment(input);

    // Verify result
    expect(result.status).toBe('PENDING');
    expect(result.payment_date).toEqual(new Date('2024-01-16'));
    expect(result.payment_proof_url).toBe('https://example.com/updated-proof.jpg');
  });

  it('should save updated data to database', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PAID',
      payment_proof_url: 'https://example.com/proof.jpg'
    };

    await updateFeePayment(input);

    // Verify database was updated
    const updatedFees = await db.select()
      .from(monthlyFeesTable)
      .where(eq(monthlyFeesTable.id, fee.id))
      .execute();

    expect(updatedFees).toHaveLength(1);
    const updatedFee = updatedFees[0];
    expect(updatedFee.status).toBe('PAID');
    expect(updatedFee.payment_proof_url).toBe('https://example.com/proof.jpg');
    expect(updatedFee.payment_date).toBeInstanceOf(Date);
    expect(parseFloat(updatedFee.amount)).toBe(100000);
  });

  it('should handle null payment_proof_url', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PAID',
      payment_proof_url: null
    };

    const result = await updateFeePayment(input);

    // Verify result
    expect(result.status).toBe('PAID');
    expect(result.payment_proof_url).toBeNull();
    expect(result.payment_date).toBeInstanceOf(Date);
  });

  it('should throw error when fee record does not exist', async () => {
    const input: UpdateFeePayment = {
      fee_id: 99999, // Non-existent ID
      status: 'PAID',
      payment_proof_url: 'https://example.com/proof.jpg'
    };

    await expect(updateFeePayment(input)).rejects.toThrow(/fee record not found/i);
  });

  it('should preserve other fee fields when updating', async () => {
    // Create test data
    const member = await createTestMember();
    const fee = await createTestFee(member.id);

    const input: UpdateFeePayment = {
      fee_id: fee.id,
      status: 'PAID',
      payment_proof_url: 'https://example.com/proof.jpg'
    };

    const result = await updateFeePayment(input);

    // Verify other fields are preserved
    expect(result.member_id).toBe(fee.member_id);
    expect(result.fee_month).toBe(fee.fee_month);
    expect(result.amount).toBe(parseFloat(fee.amount));
    expect(result.created_at).toEqual(fee.created_at);
  });
});