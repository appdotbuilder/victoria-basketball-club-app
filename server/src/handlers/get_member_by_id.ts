import { db } from '../db';
import { membersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Member } from '../schema';

export async function getMemberById(id: number): Promise<Member | null> {
  try {
    // Query member by ID
    const results = await db.select()
      .from(membersTable)
      .where(eq(membersTable.id, id))
      .execute();

    // Return null if member not found
    if (results.length === 0) {
      return null;
    }

    // Return the member data
    const member = results[0];
    return {
      ...member,
      // Ensure proper date conversion - dates should already be Date objects from timestamp columns
      birth_date: member.birth_date,
      created_at: member.created_at
    };
  } catch (error) {
    console.error('Failed to fetch member by ID:', error);
    throw error;
  }
}