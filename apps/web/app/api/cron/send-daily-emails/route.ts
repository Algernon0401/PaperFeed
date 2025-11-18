import { NextRequest, NextResponse } from 'next/server';

import { getMailer } from '@kit/mailers';
import { getSupabaseServerAdminClient } from '@kit/supabase/server-admin-client';
import { renderDailyDigestEmail } from '~/lib/server/delivery/render-daily-digest';
export const maxDuration = 300; // AI needs more time

export async function POST(req: NextRequest) {
  // Secure the endpoint
  const authToken = (req.headers.get('authorization') || '').split('Bearer ')[1];

  if (authToken !== process.env.CRON_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  const logger = console;
  logger.info('Starting daily email job...');

  try {
    // Get Supabase admin client
    const adminClient = getSupabaseServerAdminClient();
    const { data: users, error: usersError } = await adminClient
      .from('accounts')
      .select('id, name, email, daily_digest_email')
      .eq('is_personal_account', true)
      .eq('daily_digest_enabled', true);

    if (usersError) {
      throw usersError;
    }

    if (!users || users.length === 0) {
      logger.info('No users found enabled for daily digest.');
      return NextResponse.json({ success: true, message: 'No users found.' });
    }

    // Get the mailer instance
    const mailer = await getMailer();
    const from = process.env.EMAIL_SENDER;

    if (!from) {
      throw new Error('EMAIL_SENDER environment variable is not set.');
    }

    interface Failure {
      email: string;
      reason: string;
    }

    let successCount = 0;
    let failureCount = 0;
    let skippedCount = 0;
    const failures: Failure[] = [];

    // Loop through users
    for (const user of users) {
      const deliveryEmail = user.daily_digest_email || user.email;

      if (!deliveryEmail) {
        failureCount++;
        failures.push({ email: 'unknown', reason: `User ${user.id} has no email address.` });
        continue;
      }

      try {
        const userDisplayName = user.name || 'there';

        const digestResult = await renderDailyDigestEmail({
          accountId: user.id,
          userDisplayName,
        });

        if (!digestResult) {
          skippedCount++;
          logger.info(`Skipped user ${user.id}: No content generated.`);
          continue;
        }

        const { subject, html } = digestResult;

        await mailer.sendEmail({
          to: deliveryEmail,
          from,
          subject,
          html,
        });

        successCount++;
        logger.info(`Email sent to ${deliveryEmail}`);
      } catch (error) {
        failureCount++;
        failures.push({ email: deliveryEmail, reason: (error as Error).message });
        logger.error(`Failed to send email to ${deliveryEmail}:`, error);
      }
    }

    logger.info(`Daily email job complete. Sent: ${successCount}, Skipped: ${skippedCount}, Failed: ${failureCount}`);

    return NextResponse.json({
      success: true,
      message: `Job complete. Sent ${successCount}, Skipped ${skippedCount}, Failed ${failureCount}.`,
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