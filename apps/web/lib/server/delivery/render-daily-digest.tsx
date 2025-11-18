import { render } from '@react-email/render';

import { DailyDigestEmail } from '@kit/email-templates';


import { generateDailyDigestAction } from '../papers/actions'; 

interface EmailParams {
  accountId: string;
  userDisplayName: string;
}

export async function renderDailyDigestEmail(params: EmailParams) {
  const digestResult = await generateDailyDigestAction(
    params.accountId,
    params.userDisplayName,
  );

  if (
    !digestResult.success ||
    !digestResult.aiSummaryMarkdown ||
    !digestResult.papers
  ) {
    if (digestResult.error) {
      console.error(
        `[Email Render] Failed to generate digest for ${params.accountId}:`,
        digestResult.error,
      );
      throw new Error(digestResult.error);
    }
    
    console.log(
      `[Email Render] No relevant papers for ${params.accountId}, skipping email.`
    );
    return null;
  }

  const templateProps = {
    userDisplayName: params.userDisplayName,
    aiSummaryMarkdown: digestResult.aiSummaryMarkdown,
    papers: digestResult.papers,
  };

  const subject = `Your Daily Paper Digest is ready!`;

  const html = await render(<DailyDigestEmail {...templateProps} />);

  return { subject, html };
}