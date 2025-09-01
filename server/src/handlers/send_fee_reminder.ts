import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { eq, and, inArray } from 'drizzle-orm';

export async function sendFeeReminder(memberIds: number[], feeMonth: string): Promise<{ success: boolean; sent_count: number }> {
  try {
    // Validate input
    if (!Array.isArray(memberIds) || memberIds.length === 0) {
      return { success: false, sent_count: 0 };
    }

    // Validate fee month format (YYYY-MM)
    if (!/^\d{4}-\d{2}$/.test(feeMonth)) {
      throw new Error('Invalid fee month format. Expected YYYY-MM');
    }

    // Get members with their unpaid fees for the specified month
    const membersWithUnpaidFees = await db.select({
      member_id: membersTable.id,
      full_name: membersTable.full_name,
      parent_name: membersTable.parent_name,
      parent_phone: membersTable.parent_phone,
      fee_amount: monthlyFeesTable.amount,
      fee_status: monthlyFeesTable.status
    })
    .from(membersTable)
    .innerJoin(monthlyFeesTable, eq(membersTable.id, monthlyFeesTable.member_id))
    .where(and(
      inArray(membersTable.id, memberIds),
      eq(monthlyFeesTable.fee_month, feeMonth),
      eq(monthlyFeesTable.status, 'UNPAID')
    ))
    .execute();

    let sentCount = 0;

    // Send reminders to each member with unpaid fees
    for (const member of membersWithUnpaidFees) {
      try {
        // Format the reminder message
        const message = formatReminderMessage(
          member.full_name,
          member.parent_name,
          feeMonth,
          parseFloat(member.fee_amount)
        );

        // Simulate sending WhatsApp/SMS reminder
        // In a real implementation, this would integrate with WhatsApp Business API or SMS service
        const reminderSent = await sendReminderMessage(member.parent_phone, message);
        
        if (reminderSent) {
          sentCount++;
          console.log(`Reminder sent to ${member.parent_name} (${member.parent_phone}) for ${member.full_name}`);
        }
      } catch (error) {
        console.error(`Failed to send reminder to ${member.parent_name}:`, error);
        // Continue with other reminders even if one fails
      }
    }

    return {
      success: true,
      sent_count: sentCount
    };
  } catch (error) {
    console.error('Fee reminder sending failed:', error);
    throw error;
  }
}

// Helper function to format reminder message
function formatReminderMessage(memberName: string, parentName: string, feeMonth: string, amount: number): string {
  const [year, month] = feeMonth.split('-');
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const monthName = monthNames[parseInt(month) - 1];

  return `Halo Bapak/Ibu ${parentName},

Ini adalah pengingat bahwa iuran bulanan untuk ${memberName} bulan ${monthName} ${year} sebesar Rp ${amount.toLocaleString('id-ID')} belum dibayar.

Mohon segera melakukan pembayaran untuk kelancaran kegiatan latihan.

Terima kasih.

Tim Pencak Silat`;
}

// Helper function to simulate sending reminder message
// In a real implementation, this would integrate with actual messaging service
async function sendReminderMessage(phoneNumber: string, message: string): Promise<boolean> {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Simulate success/failure (in real implementation, this would be actual API response)
  // For testing purposes, we'll assume success if phone number is valid
  const isValidPhone = /^\d{10,15}$/.test(phoneNumber.replace(/\D/g, ''));
  
  if (isValidPhone) {
    // In real implementation, this would be:
    // const response = await whatsappAPI.sendMessage(phoneNumber, message);
    // return response.success;
    return true;
  }
  
  return false;
}