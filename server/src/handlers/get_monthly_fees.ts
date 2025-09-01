import { db } from '../db';
import { monthlyFeesTable, membersTable } from '../db/schema';
import { type FeeReportFilter, type MonthlyFee } from '../schema';
import { eq, and, type SQL } from 'drizzle-orm';

export const getMonthlyFees = async (filter?: FeeReportFilter): Promise<MonthlyFee[]> => {
  try {
    // Build conditions array for filtering
    const conditions: SQL<unknown>[] = [];

    if (filter?.member_id !== undefined) {
      conditions.push(eq(monthlyFeesTable.member_id, filter.member_id));
    }

    if (filter?.fee_month) {
      conditions.push(eq(monthlyFeesTable.fee_month, filter.fee_month));
    }

    if (filter?.status) {
      conditions.push(eq(monthlyFeesTable.status, filter.status));
    }

    // Build query with optional where clause
    const baseQuery = db.select().from(monthlyFeesTable);
    const query = conditions.length > 0 
      ? baseQuery.where(conditions.length === 1 ? conditions[0] : and(...conditions))
      : baseQuery;

    const results = await query.execute();

    // Convert numeric fields back to numbers before returning
    return results.map(fee => ({
      ...fee,
      amount: parseFloat(fee.amount) // Convert string back to number
    }));
  } catch (error) {
    console.error('Get monthly fees failed:', error);
    throw error;
  }
};