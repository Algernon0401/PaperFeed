import { z } from 'zod';

const _Props = z.object({
  userDisplayName: z.string(),
  productName: z.string(),
});

const subject = (props: z.infer<typeof _Props>) => {
    return `Your Daily Digest from ${props.productName}`;
};

const html = (props: z.infer<typeof _Props>) => {
  const { userDisplayName, productName } = props;

  return `
    <div>
      <h1>Here's your daily digest, ${userDisplayName}!</h1>
      <p>
        This is your daily update from ${productName}. Stay tuned for more content!
      </p>
      <p>
        Best,
        <br />
        The ${productName} Team
      </p>
    </div>
  `;
};

/**
 * @name renderDailyDigestEmail
 * @description Renders the email for the daily digest.
 * @param props
 */
export async function renderDailyDigestEmail(
  props: z.infer<typeof _Props>,
) {
  return {
    subject: subject(props),
    html: html(props),
  };
}
