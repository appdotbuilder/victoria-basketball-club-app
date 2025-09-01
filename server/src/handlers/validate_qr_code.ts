import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { type ValidateQRResponse } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function validateQRCode(qrCode: string): Promise<ValidateQRResponse> {
  try {
    // Find member by QR code
    const members = await db.select()
      .from(membersTable)
      .where(eq(membersTable.qr_code, qrCode))
      .execute();

    if (members.length === 0) {
      return {
        is_valid: false,
        member: null,
        current_fee_status: null,
        message: 'QR Code tidak ditemukan'
      };
    }

    const member = members[0];

    // Check if member is inactive
    if (!member.is_active) {
      return {
        is_valid: false,
        member: {
          ...member,
          birth_date: new Date(member.birth_date),
          created_at: new Date(member.created_at)
        },
        current_fee_status: null,
        message: 'Member tidak aktif'
      };
    }

    // Get current month in YYYY-MM format
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    // Check current month fee payment status
    const fees = await db.select()
      .from(monthlyFeesTable)
      .where(
        and(
          eq(monthlyFeesTable.member_id, member.id),
          eq(monthlyFeesTable.fee_month, currentMonth)
        )
      )
      .execute();

    const currentFeeStatus = fees.length > 0 ? fees[0].status : null;

    return {
      is_valid: true,
      member: {
        ...member,
        birth_date: new Date(member.birth_date),
        created_at: new Date(member.created_at)
      },
      current_fee_status: currentFeeStatus,
      message: 'QR Code valid'
    };

  } catch (error) {
    console.error('QR code validation failed:', error);
    throw error;
  }
}