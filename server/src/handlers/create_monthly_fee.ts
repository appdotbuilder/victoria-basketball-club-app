import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { type CreateMonthlyFee, type MonthlyFee } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createMonthlyFee(input: CreateMonthlyFee): Promise<MonthlyFee> {
  try {
    // 1. Validate member exists and is active
    const member = await db.select()
      .from(membersTable)
      .where(eq(membersTable.id, input.member_id))
      .execute();

    if (member.length === 0) {
      throw new Error('Member not found');
    }

    if (!member[0].is_active) {
      throw new Error('Member is not active');
    }

    // 2. Check if fee for this month already exists (prevent duplicates)
    const existingFee = await db.select()
      .from(monthlyFeesTable)
      .where(and(
        eq(monthlyFeesTable.member_id, input.member_id),
        eq(monthlyFeesTable.fee_month, input.fee_month)
      ))
      .execute();

    if (existingFee.length > 0) {
      throw new Error(`Monthly fee for ${input.fee_month} already exists for this member`);
    }

    // 3. Create new monthly fee record with UNPAID status
    const result = await db.insert(monthlyFeesTable)
      .values({
        member_id: input.member_id,
        fee_month: input.fee_month,
        amount: input.amount.toString(), // Convert number to string for numeric column
        status: 'UNPAID',
        payment_proof_url: null,
        payment_date: null
      })
      .returning()
      .execute();

    // 4. Convert numeric fields back to numbers before returning
    const fee = result[0];
    return {
      ...fee,
      amount: parseFloat(fee.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Monthly fee creation failed:', error);
    throw error;
  }
}