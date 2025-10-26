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
  Preview,
  Section,
  Text,
} from '@react-email/components';

interface Props {
  productName: string;
  userDisplayName: string;
}

const baseUrl = process.env.NEXT_PUBLIC_URL ?? '';

export function TestDigestEmail(props: Props) {
  const { productName, userDisplayName } = props;

  return (
    <Html>
      <Head />
      <Preview>Your {productName} Test Digest</Preview>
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
            <Heading style={heading}>Hi {userDisplayName},</Heading>
            <Text style={paragraph}>
              Here is your test digest from {productName}. This is a sample email to
              demonstrate the email delivery functionality. You can customize this
              template to fit your needs.
            </Text>

            <Section>
              <Heading as="h2" style={subHeading}>
                Featured Article
              </Heading>
              <Text style={paragraph}>
                <Link style={link} href="https://example.com">
                  The Ultimate Guide to Local Email Testing
                </Link>
                <br />
                Learn how to use tools like Mailpit to streamline your development
                workflow and ensure your emails look perfect before sending them
                to users.
              </Text>
            </Section>

            <Section>
              <Heading as="h2" style={subHeading}>
                Recent Updates
              </Heading>
              <Text style={listItem}>- New feature: Dark Mode is now available!</Text>
              <Text style={listItem}>- Improvement: Dashboard loading speed increased by 20%.</Text>
              <Text style={listItem}>- Fix: Resolved an issue with password resets.</Text>
            </Section>

            <Button
              style={button}
              href={`${baseUrl}/home/dashboard`}
            >
              Go to Dashboard
            </Button>
            <Hr style={hr} />
            <Text style={footer}>
              You are receiving this email because you are subscribed to the daily
              digest. You can manage your notification settings in your account.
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

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
};

const box = {
  padding: '0 48px',
};

const hr = {
  borderColor: '#e6ebf1',
  margin: '20px 0',
};

const heading = {
  color: '#1a1a1a',
  fontSize: '28px',
  fontWeight: 'bold',
  textAlign: 'center' as const,
};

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

const listItem = {
  ...paragraph,
  paddingLeft: '16px',
};

const link = {
  color: '#2a64d1',
  textDecoration: 'underline',
};

const button = {
  backgroundColor: '#2a64d1',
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
