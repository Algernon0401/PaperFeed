import { NextResponse } from 'next/server';

//
// this is a placeholder for the real content
//
const posts = [
  {
    title: 'First Post',
    link: 'http://localhost:3000/blog/first-post',
    description: 'This is the first post',
    pubDate: new Date().toUTCString(),
  },
  {
    title: 'Second Post',
    link: 'http://localhost:3000/blog/second-post',
    description: 'This is the second post',
    pubDate: new Date().toUTCString(),
  },
];

export async function GET() {
  const rssFeed = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
  <title>My Awesome Blog</title>
  <link>http://localhost:3000</link>
  <description>This is my awesome blog.</description>
  ${posts
    .map(
      (post) => `
    <item>
      <title>${post.title}</title>
      <link>${post.link}</link>
      <description>${post.description}</description>
      <pubDate>${post.pubDate}</pubDate>
    </item>
  `
    )
    .join('')}
</channel>
</rss>`;

  return new NextResponse(rssFeed, {
    headers: {
      'Content-Type': 'application/xml',
    },
  });
}
