import 'server-only';

import { z } from 'zod';

import { retryWithBackoff } from '@kit/mailers-shared';

interface DiscordMessage {
  content?: string;
  embeds?: Array<{
    title?: string;
    description?: string;
    url?: string;
    color?: number;
    fields?: Array<{
      name: string;
      value: string;
      inline?: boolean;
    }>;
    author?: {
      name: string;
      url?: string;
      icon_url?: string;
    };
    footer?: {
      text: string;
      icon_url?: string;
    };
    timestamp?: string;
  }>;
}

export async function sendDiscordNotification(
  webhookUrl: string,
  message: string | DiscordMessage,
) {
  const body = typeof message === 'string' ? { content: message } : message;

  const sendRequest = () =>
    fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

  const response = await retryWithBackoff(async () => {
    const res = await sendRequest();

    if (!res.ok) {
      // Throw an error to trigger a retry
      const errorBody = await res.text();
      throw new Error(
        `Failed to send Discord notification: ${res.statusText} - ${errorBody}`,
      );
    }

    return res;
  });

  if (!response.ok) {
    throw new Error(
      `Failed to send Discord notification after multiple retries: ${response.statusText}`,
    );
  }

  console.log('Successfully sent Discord notification.');
}
