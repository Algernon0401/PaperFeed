import { NextRequest, NextResponse } from 'next/server';

import { getMailer } from '@kit/mailers';
import { renderDailyDigestEmail } from '@kit/email-templates';
import { getSupabaseServerAdminClient } from '@kit/supabase/server-admin-client';

export async function POST(req: NextRequest) {
  // 1. Secure the endpoint with a secret token
  const authToken = (req.headers.get('authorization') || '').split('Bearer ')[1];

  if (authToken !== process.env.CRON_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  const logger = console; // Replace with actual logger if available
  logger.info('Starting daily email job...');

  try {
    // 2. Get Supabase admin client and fetch all personal accounts
    const adminClient = getSupabaseServerAdminClient();
    const { data: users, error: usersError } = await adminClient
      .from('accounts')
      .select(`name, email`)
      .eq('is_personal_account', true);

    if (usersError) {
      throw usersError;
    }

    if (!users || users.length === 0) {
      logger.info('No users found to send emails to.');
      return NextResponse.json({ success: true, message: 'No users found.' });
    }

    // 3. Get the mailer instance
    const mailer = await getMailer();
    const from = process.env.EMAIL_SENDER;
    const productName = 'Makerkit'; // Or get from env

    if (!from) {
      throw new Error('EMAIL_SENDER environment variable is not set.');
    }

    interface Failure {
      email: string;
      reason: string;
    }

    let successCount = 0;
    let failureCount = 0;
    const failures: Failure[] = [];

    // 4. Loop through users and send emails
    for (const user of users) {
      if (!user.email) {
        failureCount++;
        failures.push({ email: 'unknown', reason: 'User has no email address.' });
        continue;
      }

      try {
        const userDisplayName = user.name || 'there';

        const { subject, html } = await renderDailyDigestEmail({
          userDisplayName,
          productName,
        });

        await mailer.sendEmail({
          to: user.email as string,
          from,
          subject,
          html,
        });

        successCount++;
      } catch (error) {
        failureCount++;
        failures.push({ email: user.email, reason: (error as Error).message });
        logger.error(`Failed to send email to ${user.email}:`, error);
      }
    }

    logger.info(`Daily email job complete. Success: ${successCount}, Failed: ${failureCount}`);

    return NextResponse.json({
      success: true,
      message: `Job complete. Sent ${successCount} emails successfully, ${failureCount} failed.`,
      failures,
    });
  } catch (error) {
    logger.error('Cron job for daily emails failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';

    return NextResponse.json(
      { success: false, message: 'Job failed.', error: errorMessage },
      { status: 500 }
    );
  }
}
