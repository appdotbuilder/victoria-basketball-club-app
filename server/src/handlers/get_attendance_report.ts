import { db } from '../db';
import { attendanceTable, membersTable } from '../db/schema';
import { type AttendanceReportFilter, type Attendance } from '../schema';
import { eq, and, gte, lte, between, desc } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

export async function getAttendanceReport(filter?: AttendanceReportFilter): Promise<Attendance[]> {
  try {
    // Build conditions array for filtering
    const conditions: SQL<unknown>[] = [];

    if (filter) {
      // Filter by specific member
      if (filter.member_id !== undefined) {
        conditions.push(eq(attendanceTable.member_id, filter.member_id));
      }

      // Filter by date range
      if (filter.start_date && filter.end_date) {
        conditions.push(between(attendanceTable.training_date, filter.start_date, filter.end_date));
      } else {
        // Individual date filters
        if (filter.start_date) {
          conditions.push(gte(attendanceTable.training_date, filter.start_date));
        }
        if (filter.end_date) {
          conditions.push(lte(attendanceTable.training_date, filter.end_date));
        }
      }

      // Filter by specific month (format: YYYY-MM)
      if (filter.month) {
        const [year, month] = filter.month.split('-');
        const startOfMonth = new Date(parseInt(year), parseInt(month) - 1, 1);
        const endOfMonth = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59, 999);
        
        conditions.push(between(attendanceTable.training_date, startOfMonth, endOfMonth));
      }
    }

    // Start with base query including member join for validation
    let query = db.select({
      id: attendanceTable.id,
      member_id: attendanceTable.member_id,
      training_date: attendanceTable.training_date,
      is_present: attendanceTable.is_present,
      recorded_by: attendanceTable.recorded_by,
      created_at: attendanceTable.created_at,
    })
    .from(attendanceTable)
    .innerJoin(membersTable, eq(attendanceTable.member_id, membersTable.id));

    // Apply conditions to the base query
    const filteredQuery = conditions.length > 0
      ? query.where(conditions.length === 1 ? conditions[0] : and(...conditions))
      : query;

    // Execute query with ordering
    const results = await filteredQuery
      .orderBy(desc(attendanceTable.training_date))
      .execute();

    // Transform results to match Attendance schema
    return results.map(result => ({
      id: result.id,
      member_id: result.member_id,
      training_date: result.training_date,
      is_present: result.is_present,
      recorded_by: result.recorded_by,
      created_at: result.created_at,
    }));

  } catch (error) {
    console.error('Attendance report generation failed:', error);
    throw error;
  }
}