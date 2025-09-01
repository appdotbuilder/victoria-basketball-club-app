import { db } from '../db';
import { membersTable } from '../db/schema';
import { type MemberRegistration, type Member } from '../schema';
import { sql } from 'drizzle-orm';

export const registerMember = async (input: MemberRegistration): Promise<Member> => {
  try {
    // Generate unique member number in format VBC{YEAR}{INCREMENT}
    const currentYear = new Date().getFullYear();
    const yearPrefix = `VBC${currentYear}`;
    
    // Get the latest member number for the current year
    const latestMember = await db.execute(sql`
      SELECT member_number 
      FROM members 
      WHERE member_number LIKE ${yearPrefix + '%'}
      ORDER BY member_number DESC 
      LIMIT 1
    `);
    
    let nextNumber = 1;
    if (latestMember.rows.length > 0) {
      const lastNumber = latestMember.rows[0]['member_number'] as string;
      const lastIncrement = parseInt(lastNumber.substring(yearPrefix.length));
      nextNumber = lastIncrement + 1;
    }
    
    const memberNumber = `${yearPrefix}${nextNumber.toString().padStart(3, '0')}`;
    
    // Generate unique QR code string
    const qrCode = `QR_${memberNumber}_${Date.now()}`;
    
    // Insert member record
    const result = await db.insert(membersTable)
      .values({
        member_number: memberNumber,
        qr_code: qrCode,
        full_name: input.full_name,
        birth_date: input.birth_date,
        school_class: input.school_class,
        home_address: input.home_address,
        parent_name: input.parent_name,
        parent_phone: input.parent_phone,
        medical_condition: input.medical_condition,
        photo_url: input.photo_url,
        is_active: true
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Member registration failed:', error);
    throw error;
  }
};