import { render } from '@react-email/render';

import { TestDigestEmail } from './components/test-digest-email';

interface EmailParams {
  productName: string;
  userDisplayName: string;
}

/**
 * Renders the test digest email and returns the HTML and subject.
 * @param params
 */
export async function renderTestDigestEmail(params: EmailParams) {
  const subject = `Your Daily Digest from ${params.productName}`;

  const html = await render(<TestDigestEmail {...params} />);

  return { subject, html };
}
