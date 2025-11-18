import 'server-only';

import { z } from 'zod';

import { Mailer, MailerSchema, retryWithBackoff } from '@kit/mailers-shared';

type Config = z.infer<typeof MailerSchema>;

const RESEND_API_KEY = z
  .string({
    description: 'The API key for the Resend API',
    required_error: 'Please provide the API key for the Resend API',
  })
  .parse(process.env.RESEND_API_KEY);

export function createResendMailer() {
  return new ResendMailer();
}

/**
 * A class representing a mailer using the Resend HTTP API.
 * @implements {Mailer}
 */


class ResendMailer implements Mailer {
  async sendEmail(config: Config) {
    const contentObject =
      'text' in config
        ? {
            text: config.text,
          }
        : {
            html: config.html,
          };

    const sendRequest = () =>
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: config.from,
          to: [config.to],
          subject: config.subject,
          ...contentObject,
        }),
      });

    const res = await retryWithBackoff(async () => {
      const response = await sendRequest();

      if (!response.ok) {
        // Throw an error to trigger a retry
        throw new Error(`Failed to send email: ${response.statusText}`);
      }

      return response;
    });

    if (!res.ok) {
      throw new Error(`Failed to send email after multiple retries: ${res.statusText}`);
    }
  }
}
