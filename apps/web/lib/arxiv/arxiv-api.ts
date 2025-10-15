import { parseString } from 'xml2js';

export interface ArxivPaper {
  id: string;
  title: string;
  authors: string[];
  summary: string;
  published: Date;
  pdfUrl: string;
  link: string;
}

export class ArxivService {
  private baseUrl = 'https://export.arxiv.org/api/query';

  async searchPapers(
    query: string,
    maxResults: number = 20,
    start: number = 0
  ): Promise<ArxivPaper[]> {
    const searchUrl = `${this.baseUrl}?search_query=${encodeURIComponent(query)}&start=${start}&max_results=${maxResults}&sortBy=submittedDate&sortOrder=descending`;

    try {
      const response = await fetch(searchUrl);
      const xmlText = await response.text();
      return await this.parseXmlResponse(xmlText);
    } catch (error) {
      console.error('arXiv API error:', error);
      throw new Error('Failed to fetch papers from arXiv');
    }
  }

  private async parseXmlResponse(xmlText: string): Promise<ArxivPaper[]> {
    return new Promise((resolve, reject) => {
      parseString(xmlText, (err, result) => {
        if (err) {
          reject(err);
          return;
        }

        try {
          const entries = result.feed.entry || [];
          const papers: ArxivPaper[] = entries.map((entry: any) => {
            const id = entry.id[0].split('/').pop().split('v')[0];
            const title = entry.title[0].replace(/\s+/g, ' ').trim();
            const authors = entry.author ? entry.author.map((a: any) => a.name[0]) : [];
            const summary = entry.summary[0].replace(/\s+/g, ' ').trim();
            const published = new Date(entry.published[0]);
            const pdfUrl = entry.link.find((link: any) => link.$.title === 'pdf')?.$.href || '';
            
            return {
              id,
              title,
              authors,
              summary,
              published,
              pdfUrl,
              link: `https://arxiv.org/abs/${id}`
            };
          });

          resolve(papers);
        } catch (parseError) {
          reject(parseError);
        }
      });
    });
  }
}

export const arxivService = new ArxivService();
