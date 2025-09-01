import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { membersTable, monthlyFeesTable } from '../db/schema';
import { sendFeeReminder } from '../handlers/send_fee_reminder';

// Test data setup
const testMember1 = {
  member_number: 'PSA001',
  qr_code: 'QR001',
  full_name: 'Ahmad Sutanto',
  birth_date: new Date('2010-05-15'),
  school_class: 'SMP Negeri 1 - Kelas 8A',
  home_address: 'Jl. Merdeka No. 123',
  parent_name: 'Budi Sutanto',
  parent_phone: '081234567890',
  medical_condition: null,
  photo_url: null,
  is_active: true
};

const testMember2 = {
  member_number: 'PSA002',
  qr_code: 'QR002',
  full_name: 'Siti Aminah',
  birth_date: new Date('2011-03-20'),
  school_class: 'SMP Negeri 2 - Kelas 7B',
  home_address: 'Jl. Sudirman No. 456',
  parent_name: 'Ali Rahman',
  parent_phone: '081987654321',
  medical_condition: null,
  photo_url: null,
  is_active: true
};

const testMember3 = {
  member_number: 'PSA003',
  qr_code: 'QR003',
  full_name: 'Rudi Pratama',
  birth_date: new Date('2009-12-10'),
  school_class: 'SMA Negeri 1 - Kelas 10A',
  home_address: 'Jl. Gatot Subroto No. 789',
  parent_name: 'Eko Pratama',
  parent_phone: 'invalid-phone', // Invalid phone for testing
  medical_condition: null,
  photo_url: null,
  is_active: true
};

describe('sendFeeReminder', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should send reminders to members with unpaid fees', async () => {
    // Create test members
    const members = await db.insert(membersTable)
      .values([testMember1, testMember2])
      .returning()
      .execute();

    // Create unpaid monthly fees
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        },
        {
          member_id: members[1].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id, members[1].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(2);
  });

  it('should only send reminders for unpaid fees', async () => {
    // Create test member
    const members = await db.insert(membersTable)
      .values([testMember1, testMember2])
      .returning()
      .execute();

    // Create mixed fee statuses
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        },
        {
          member_id: members[1].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'PAID' // Already paid
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id, members[1].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(1); // Only one unpaid fee
  });

  it('should only send reminders for specified fee month', async () => {
    // Create test member
    const members = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create fees for different months
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        },
        {
          member_id: members[0].id,
          fee_month: '2024-02',
          amount: '50000',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(1); // Only January fee
  });

  it('should handle members without unpaid fees', async () => {
    // Create test member
    const members = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Create only paid fees
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'PAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(0); // No unpaid fees to remind
  });

  it('should handle non-existent member IDs gracefully', async () => {
    const result = await sendFeeReminder([999, 1000], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(0);
  });

  it('should handle empty member ID array', async () => {
    const result = await sendFeeReminder([], '2024-01');

    expect(result.success).toBe(false);
    expect(result.sent_count).toBe(0);
  });

  it('should handle invalid fee month format', async () => {
    const members = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    await expect(sendFeeReminder([members[0].id], 'invalid-month'))
      .rejects
      .toThrow(/invalid fee month format/i);
  });

  it('should handle failed message sending attempts', async () => {
    // Create test member with invalid phone
    const members = await db.insert(membersTable)
      .values([testMember3]) // Has invalid phone number
      .returning()
      .execute();

    // Create unpaid fee
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(0); // Failed to send due to invalid phone
  });

  it('should handle mixed success and failure cases', async () => {
    // Create test members - one with valid phone, one with invalid
    const members = await db.insert(membersTable)
      .values([testMember1, testMember3])
      .returning()
      .execute();

    // Create unpaid fees for both
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        },
        {
          member_id: members[1].id,
          fee_month: '2024-01',
          amount: '50000',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id, members[1].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(1); // Only one successful send
  });

  it('should handle various fee month formats correctly', async () => {
    const members = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-12',
          amount: '50000',
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id], '2024-12');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(1);
  });

  it('should handle numeric conversions correctly', async () => {
    const members = await db.insert(membersTable)
      .values([testMember1])
      .returning()
      .execute();

    // Test with different fee amounts
    await db.insert(monthlyFeesTable)
      .values([
        {
          member_id: members[0].id,
          fee_month: '2024-01',
          amount: '75000.50', // Decimal amount
          status: 'UNPAID'
        }
      ])
      .execute();

    const result = await sendFeeReminder([members[0].id], '2024-01');

    expect(result.success).toBe(true);
    expect(result.sent_count).toBe(1);
  });
});