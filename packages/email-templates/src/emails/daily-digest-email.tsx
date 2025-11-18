import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Markdown,
  Preview,
  Section,
  Text,
} from '@react-email/components';

interface PaperLink {
  title: string;
  link: string | null;
}

interface DailyDigestEmailProps {
  userDisplayName: string;
  aiSummaryMarkdown: string;
  papers: PaperLink[];
}

const baseUrl = process.env.NEXT_PUBLIC_URL ?? '';

export function DailyDigestEmail(props: DailyDigestEmailProps) {
  const { 
    userDisplayName, 
    aiSummaryMarkdown, 
    papers 
  } = props;
  
  const productName = "Daily Paper";

  return (
    <Html>
      <Head />
      <Preview>Your Daily Paper Digest is here!</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={box}>
            <Img
              src={`${baseUrl}/static/images/logo.png`}
              width="50"
              height="50"
              alt={productName}
            />
            <Hr style={hr} />
            
            <Markdown
              markdownCustomStyles={{
                h2: subHeading,
                p: paragraph,
                link: link,
              }}
            >
              {aiSummaryMarkdown}
            </Markdown>

            <Section style={{ marginTop: '24px' }}>
              <Heading as="h2" style={subHeading}>
                Your Paper Links
              </Heading>
              
              {papers.map((paper, index) => (
                <Text key={index} style={{ ...paragraph, marginBottom: '16px' }}>
                  <b>{index + 1}. {paper.title}</b>
                  <br />
                  <Link 
                    style={link} 
                    href={paper.link ?? '#'}
                  >
                    {paper.link ? 'Read Paper' : 'Link not available'}
                  </Link>
                </Text>
              ))}
            </Section>

            <Button style={button} href={`${baseUrl}/home/settings/notifications`}>
              Manage your Notification Settings
            </Button>

            <Hr style={hr} />

            <Text style={footer}>
              You're receiving this because you subscribed to the daily
              digest.
            </Text>
            <Text style={footer}>
              {productName}, Inc. | 123 Main St, Anytown, USA
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const main = { /* ... */ };
const container = { /* ... */ };
const box = { /* ... */ };
const hr = { /* ... */ };
const heading = { /* ... */ };
const subHeading = {
  color: '#333',
  fontSize: '20px',
  fontWeight: 'bold',
  marginTop: '24px',
};
const paragraph = {
  color: '#525f7f',
  fontSize: '16px',
  lineHeight: '24px',
  textAlign: 'left' as const,
};
const link = {
  color: '#007bff',
  textDecoration: 'underline',
};
const button = {
  backgroundColor: '#007bff',
  borderRadius: '5px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  width: '100%',
  padding: '12px',
};
const footer = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
};