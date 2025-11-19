import { test, expect } from '@playwright/test';

test('RSS feed should be generated correctly', async ({ request }) => {
  // When
  const response = await request.get('/rss.xml');
  const body = await response.text();

  // Then
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/xml');

  expect(body).toContain('<title>My Awesome Blog</title>');
  expect(body).toContain('<description>This is my awesome blog.</description>');
  expect(body).toContain('<item>');
  expect(body).toContain('<title>First Post</title>');
  expect(body).toContain('<title>Second Post</title>');
});
