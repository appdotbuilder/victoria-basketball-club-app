import { db } from '../db';
import { monthlyFeesTable } from '../db/schema';
import { type MonthlyFee } from '../schema';
import { eq, and, desc } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

export async function getMemberFeeStatus(memberId: number, feeMonth?: string): Promise<MonthlyFee[]> {
  try {
    // Build conditions array
    const conditions: SQL<unknown>[] = [];
    
    // Always filter by member_id
    conditions.push(eq(monthlyFeesTable.member_id, memberId));
    
    // Add month filter if provided
    if (feeMonth) {
      conditions.push(eq(monthlyFeesTable.fee_month, feeMonth));
    }

    // Build query with conditional limit
    const baseQuery = db.select()
      .from(monthlyFeesTable)
      .where(and(...conditions))
      .orderBy(desc(monthlyFeesTable.fee_month));

    // Execute with or without limit
    const results = feeMonth 
      ? await baseQuery.execute()
      : await baseQuery.limit(12).execute();

    // Convert numeric fields back to numbers
    return results.map(fee => ({
      ...fee,
      amount: parseFloat(fee.amount)
    }));
  } catch (error) {
    console.error('Get member fee status failed:', error);
    throw error;
  }
}