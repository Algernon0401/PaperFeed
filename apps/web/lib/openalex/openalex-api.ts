/**
 * A service for interacting with the OpenAlex API.
 * @see https://docs.openalex.org/
 */

// The abstract is returned as an inverted index. This helper function reconstructs the original abstract string.
function reconstructAbstract(invertedIndex: Record<string, number[]>): string {
  if (!invertedIndex) {
    return 'Abstract not available.';
  }

  const wordPositions: { [key: number]: string } = {};
  let maxPosition = -1;

  for (const word in invertedIndex) {
    const positions = invertedIndex[word];
    if (positions) {
      for (const position of positions) {
        wordPositions[position] = word;
        if (position > maxPosition) {
          maxPosition = position;
        }
      }
    }
  }

  const words = new Array(maxPosition + 1);
  for (let i = 0; i <= maxPosition; i++) {
    words[i] = wordPositions[i] || '';
  }

  return words.join(' ');
}

export interface OpenAlexWork {
  id: string;
  title: string;
  authors: string[];
  summary: string;
  publicationDate: string;
  pdfUrl: string | null;
  link: string;
}

export class OpenAlexService {
  private baseUrl = 'https://api.openalex.org';

  /**
   * Searches for works (papers) by a specific topic (concept display name).
   * @param topic - The topic to search for, e.g., "Machine learning".
   * @param maxResults - The maximum number of results to return.
   * @returns A promise that resolves to an array of OpenAlexWork objects.
   */
  async searchWorksByTopic(
    topic: string,
    maxResults: number = 25,
  ): Promise<OpenAlexWork[]> {
    // Add a mailto parameter for polite API usage, as recommended by OpenAlex.
    // Replace with your own email for better traceability.
    const email = 'z5521517@ad.unsw.edu.au';
    const searchUrl = `${this.baseUrl}/works?filter=default.search:${encodeURIComponent(topic)}&sort=publication_date:desc&per_page=${maxResults}&mailto=${email}`;

    try {
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36',
        },
      });
      if (!response.ok) {
        throw new Error(`OpenAlex API error: ${response.statusText}`);
      }
      const data = await response.json();

      const works = data.results || [];
      return works.map(this.parseWorkResponse);
    } catch (error) {
      console.error('OpenAlex API error:', error);
      throw new Error('Failed to fetch papers from OpenAlex');
    }
  }

  private parseWorkResponse(work: any): OpenAlexWork {
    const id = work.id;
    const title = work.display_name;
    const authors =
      work.authorships?.map(
        (authorship: any) => authorship.author.display_name,
      ) || [];
    const summary = reconstructAbstract(work.abstract_inverted_index);
    const publicationDate = work.publication_date;
    
    // The primary_location provides the best chance of finding a PDF.
    // It can be in `pdf_url` or the `landing_page_url` might lead to it.
    const pdfUrl = work.primary_location?.pdf_url || work.primary_location?.landing_page_url || null;

    return {
      id,
      title,
      authors,
      summary,
      publicationDate,
      pdfUrl,
      link: id, // The ID is the canonical URL for the work
    };
  }
}

export const openAlexService = new OpenAlexService();