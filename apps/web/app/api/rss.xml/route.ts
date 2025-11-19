
import RSS from 'rss';

// this is a placeholder.
async function getPosts() {
  return [
    {
      title: 'Post 1',
      description: 'This is the first post',
      date: new Date('2024-01-01'),
      slug: 'post-1',
    },
    {
      title: 'Post 2',
      description: 'This is the second post',
      date: new Date('2024-01-02'),
      slug: 'post-2',
    },
  ];
}

export async function GET() {
  const feed = new RSS({
    title: 'My Awesome Blog',
    description: 'A blog about something',
    feed_url: 'http://localhost:3000/api/rss.xml',
    site_url: 'http://localhost:3000',
    language: 'en',
  });

  const posts = await getPosts();

  posts.forEach((post) => {
    feed.item({
      title: post.title,
      description: post.description,
      url: `http://localhost:3000/blog/${post.slug}`,
      date: post.date,
    });
  });

  return new Response(feed.xml(), {
    headers: {
      'Content-Type': 'application/xml',
    },
  });
}
