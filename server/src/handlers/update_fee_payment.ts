import { db } from '../db';
import { monthlyFeesTable } from '../db/schema';
import { type UpdateFeePayment, type MonthlyFee } from '../schema';
import { eq } from 'drizzle-orm';

export const updateFeePayment = async (input: UpdateFeePayment): Promise<MonthlyFee> => {
  try {
    // First, verify the fee record exists
    const existingFee = await db.select()
      .from(monthlyFeesTable)
      .where(eq(monthlyFeesTable.id, input.fee_id))
      .execute();

    if (existingFee.length === 0) {
      throw new Error('Fee record not found');
    }

    // Prepare update values
    const updateValues: any = {
      status: input.status,
      payment_proof_url: input.payment_proof_url,
    };

    // Set payment_date based on status and input
    if (input.status === 'PAID') {
      // Use provided payment_date or current timestamp if status is PAID
      updateValues.payment_date = input.payment_date || new Date();
    } else if (input.status === 'PENDING') {
      // For PENDING status, keep existing payment_date or set to null if not provided
      updateValues.payment_date = input.payment_date || null;
    }

    // Update the fee record
    const result = await db.update(monthlyFeesTable)
      .set(updateValues)
      .where(eq(monthlyFeesTable.id, input.fee_id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const updatedFee = result[0];
    return {
      ...updatedFee,
      amount: parseFloat(updatedFee.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Fee payment update failed:', error);
    throw error;
  }
};