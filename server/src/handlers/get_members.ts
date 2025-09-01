import { db } from '../db';
import { membersTable, monthlyFeesTable, attendanceTable } from '../db/schema';
import { type MemberWithDetails, type MemberFilter } from '../schema';
import { eq, and, like, count, desc, SQL } from 'drizzle-orm';

export async function getMembers(filter?: MemberFilter): Promise<MemberWithDetails[]> {
  try {
    // Get current month for fee status check
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    // Prepare filter conditions
    const conditions: SQL<unknown>[] = [];

    if (filter?.name) {
      conditions.push(like(membersTable.full_name, `%${filter.name}%`));
    }

    if (filter?.school) {
      conditions.push(like(membersTable.school_class, `%${filter.school}%`));
    }

    if (filter?.is_active !== undefined) {
      conditions.push(eq(membersTable.is_active, filter.is_active));
    }

    // Build query with all clauses in proper order
    const baseQuery = db.select({
      id: membersTable.id,
      member_number: membersTable.member_number,
      qr_code: membersTable.qr_code,
      full_name: membersTable.full_name,
      birth_date: membersTable.birth_date,
      school_class: membersTable.school_class,
      home_address: membersTable.home_address,
      parent_name: membersTable.parent_name,
      parent_phone: membersTable.parent_phone,
      medical_condition: membersTable.medical_condition,
      photo_url: membersTable.photo_url,
      is_active: membersTable.is_active,
      created_at: membersTable.created_at,
      current_fee_status: monthlyFeesTable.status,
      total_attendances: count(attendanceTable.id),
    })
    .from(membersTable)
    .leftJoin(
      monthlyFeesTable,
      and(
        eq(monthlyFeesTable.member_id, membersTable.id),
        eq(monthlyFeesTable.fee_month, currentMonth)
      )
    )
    .leftJoin(attendanceTable, eq(attendanceTable.member_id, membersTable.id));

    // Apply where clause if conditions exist
    const queryWithWhere = conditions.length > 0 
      ? baseQuery.where(conditions.length === 1 ? conditions[0] : and(...conditions))
      : baseQuery;

    // Complete the query with groupBy and orderBy
    const finalQuery = queryWithWhere
      .groupBy(
        membersTable.id,
        membersTable.member_number,
        membersTable.qr_code,
        membersTable.full_name,
        membersTable.birth_date,
        membersTable.school_class,
        membersTable.home_address,
        membersTable.parent_name,
        membersTable.parent_phone,
        membersTable.medical_condition,
        membersTable.photo_url,
        membersTable.is_active,
        membersTable.created_at,
        monthlyFeesTable.status
      )
      .orderBy(desc(membersTable.created_at));

    const results = await finalQuery.execute();

    // Convert and return results with proper types
    return results.map(result => ({
      id: result.id,
      member_number: result.member_number,
      qr_code: result.qr_code,
      full_name: result.full_name,
      birth_date: result.birth_date,
      school_class: result.school_class,
      home_address: result.home_address,
      parent_name: result.parent_name,
      parent_phone: result.parent_phone,
      medical_condition: result.medical_condition,
      photo_url: result.photo_url,
      is_active: result.is_active,
      created_at: result.created_at,
      current_fee_status: result.current_fee_status,
      total_attendances: result.total_attendances,
    }));

  } catch (error) {
    console.error('Get members failed:', error);
    throw error;
  }
}