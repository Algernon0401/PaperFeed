'use server';

import { z } from 'zod';

import { getMailer } from '@kit/mailers';
import { enhanceAction } from '@kit/next/actions';
import { sendDiscordNotification } from '@kit/discord';
import { getSupabaseServerAdminClient } from '@kit/supabase/server-admin-client';

import { ContactEmailSchema } from '../contact-email.schema';

const contactEmail = z
  .string({
    description: `The email where you want to receive the contact form submissions.`,
    required_error:
      'Contact email is required. Please use the environment variable CONTACT_EMAIL.',
  })
  .parse(process.env.CONTACT_EMAIL);

const emailFrom = z
  .string({
    description: `The email sending address.`,
    required_error:
      'Sender email is required. Please use the environment variable EMAIL_SENDER.',
  })
  .parse(process.env.EMAIL_SENDER);

export const sendContactEmail = enhanceAction(
  async (data) => {
    const mailer = await getMailer();

    await mailer.sendEmail({
      to: contactEmail,
      from: emailFrom,
      subject: 'Contact Form Submission',
      html: `
        <p>
          You have received a new contact form submission.
        </p>

        <p>Name: ${data.name}</p>
        <p>Email: ${data.email}</p>
        <p>Message: ${data.message}</p>
      `,
    });

    // Also send a notification to Discord
    try {
      const client = getSupabaseServerAdminClient();

      // Fetch the first available webhook URL from the database
      const { data: webhook, error } = await client
        .from('discord_webhooks')
        .select('webhook_url')
        .limit(1)
        .single();

      if (error || !webhook) {
        console.error('No Discord webhook configured or failed to fetch.', error);
      } else {
        const message = {
          content: 'New Contact Form Submission',
          embeds: [
            {
              title: 'Contact Form Submission',
              color: 5814783, // A nice blue color
              fields: [
                {
                  name: 'Name',
                  value: data.name,
                  inline: true,
                },
                {
                  name: 'Email',
                  value: data.email,
                  inline: true,
                },
                {
                  name: 'Message',
                  value: data.message,
                },
              ],
              timestamp: new Date().toISOString(),
            },
          ],
        };

        await sendDiscordNotification(webhook.webhook_url, message);
      }
    } catch (error) {
      console.error(`Failed to send Discord notification:`, error);
      // Do not block the main flow if Discord notification fails
    }

    return {};
  },
  {
    schema: ContactEmailSchema,
    auth: false,
  },
);
