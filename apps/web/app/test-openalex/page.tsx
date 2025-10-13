
import { openAlexService, OpenAlexWork } from '~/lib/openalex/openalex-api';

async function OpenAlexTestPage() {
  let works: OpenAlexWork[] = [];
  let error: string | null = null;

  const testTopic = 'Online Learning and Analytics';

  try {
    // Fetch works from the OpenAlex service
    works = await openAlexService.searchWorksByTopic(testTopic, 10);
  } catch (e) {
    error = e instanceof Error ? e.message : 'An unknown error occurred.';
  }

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif', lineHeight: '1.6' }}>
      <h1 style={{ borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
        OpenAlex API Test Page
      </h1>
      
      <p>This page tests the <strong>OpenAlexService</strong> by fetching the 10 most recent papers on the topic: <strong>"{testTopic}"</strong>.</p>

      {error && (
        <div style={{ color: 'red', background: '#ffeeee', padding: '1rem', borderRadius: '8px' }}>
          <h2>Error Fetching Data</h2>
          <p>{error}</p>
        </div>
      )}

      {works.length > 0 && (
        <div>
          <h2>Fetched {works.length} Papers:</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {works.map((work) => (
              <div key={work.id} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px' }}>
                <h3 style={{ marginTop: 0 }}>
                  <a href={work.link} target="_blank" rel="noopener noreferrer">
                    {work.title}
                  </a>
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#555' }}>
                  <strong>Authors:</strong> {work.authors.join(', ')}
                  <br />
                  <strong>Publication Date:</strong> {work.publicationDate}
                </p>
                <p style={{ fontSize: '0.95rem' }}>
                  {work.summary.substring(0, 500)}...
                </p>
                {work.pdfUrl && (
                  <a href={work.pdfUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#d9534f' }}>
                    [PDF Link]
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!error && works.length === 0 && (
        <p>No works found for the topic.</p>
      )}
    </div>
  );
}

export default OpenAlexTestPage;
