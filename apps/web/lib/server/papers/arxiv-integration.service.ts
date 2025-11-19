import { parseString } from 'xml2js';

// Add type definitions related to XML parsing
interface ArxivAuthor {
  name: string[];
}

interface ArxivLink {
  $: {
    title?: string;
    href: string;
    rel?: string;
    type?: string;
  };
}

interface ArxivCategory {
  $: {
    term: string;
    scheme?: string;
  };
}

interface ArxivEntry {
  id: string[];
  title: string[];
  author?: ArxivAuthor[];
  summary: string[];
  published: string[];
  link: ArxivLink[];
  category?: ArxivCategory | ArxivCategory[];
  'arxiv:primary_category'?: ArxivCategory | ArxivCategory[];
  primary_category?: ArxivCategory | ArxivCategory[];
}

interface ArxivFeed {
  feed: {
    entry?: ArxivEntry[];
  };
}

export interface ArxivPaper {
  id: string;
  title: string;
  authors: string[];
  summary: string;
  published: Date;
  pdfUrl: string;
  link: string;
  subjects: string[];
  keywords: string[];
  source: 'arxiv';
}

export class ArxivKeywordMapper {
  private static readonly CATEGORY_TO_KEYWORD: { [key: string]: string[] } = {
    'cs.AI': ['Artificial Intelligence'],
    'cs.LG': ['Machine Learning'],
    'cs.CL': ['Natural Language Processing', 'Computational Linguistics'],
    'cs.CV': ['Computer Vision'],
    'cs.NE': ['Neural Networks', 'Evolutionary Computing'],
    'cs.RO': ['Robotics'],
    'cs.SY': ['Control Systems', 'Systems Theory'],
    'cs.SE': ['Software Engineering'],
    'cs.DC': ['Distributed Computing'],
    'cs.PL': ['Programming Languages'],
    'cs.DB': ['Databases'],
    'cs.CR': ['Cryptography', 'Security'],
    'cs.DS': ['Data Structures', 'Algorithms'],
    'cs.IR': ['Information Retrieval'],
    'cs.NI': ['Networking'],
    'cs.OS': ['Operating Systems'],
    'cs.CY': ['Computers and Society'],
    
    'stat.ML': ['Machine Learning', 'Statistics'],
    'stat.AP': ['Applied Statistics'],
    'stat.TH': ['Statistical Theory'],
    'math.ST': ['Statistical Theory'],
    'math.OC': ['Optimization', 'Control Theory'],
    'physics.data-an': ['Data Analysis', 'Physics'],
    'q-bio.QM': ['Quantitative Biology', 'Machine Learning'],
    
    'math.NA': ['Numerical Analysis'],
    'math.DS': ['Dynamical Systems'],
    'math.PR': ['Probability'],
    'math.AT': ['Algebraic Topology'],
    
    'physics.comp-ph': ['Computational Physics'],
    'cond-mat.dis-nn': ['Disordered Systems', 'Neural Networks'],
    
    'eess.SY': ['Control Systems', 'Signal Processing'],
    'eess.AS': ['Audio Processing', 'Speech Processing'],
    'eess.IV': ['Image Processing'],
    'eess.SP': ['Signal Processing'],
  };
  
  static categoriesToKeywords(categories: string[]): string[] {
    const keywords = new Set<string>();
    
    categories.forEach(category => {
      if (this.CATEGORY_TO_KEYWORD[category]) {
        this.CATEGORY_TO_KEYWORD[category].forEach(keyword => {
          keywords.add(keyword);
        });
      } else {
        const genericKeywords = this.extractGenericKeywords(category);
        genericKeywords.forEach(keyword => keywords.add(keyword));
      }
    });
    
    return Array.from(keywords);
  }
  
  private static extractGenericKeywords(category: string): string[] {
    const keywords: string[] = [];
    const [domain, subfield] = category.split('.');
    
    const domainKeywords = {
      'cs': 'Computer Science',
      'stat': 'Statistics', 
      'math': 'Mathematics',
      'physics': 'Physics',
      'eess': 'Electrical Engineering',
      'q-bio': 'Quantitative Biology',
      'cond-mat': 'Condensed Matter'
    } as const;

    const isValidDomain = (key: string): key is keyof typeof domainKeywords => {
      return key in domainKeywords;
    };

    const subfieldMap = {
      'AI': 'Artificial Intelligence',
      'LG': 'Machine Learning',
      'CL': 'Natural Language Processing',
      'CV': 'Computer Vision',
      'NE': 'Neural Networks',
      'RO': 'Robotics',
      'ML': 'Machine Learning',
      'AP': 'Applications',
      'TH': 'Theory',
      'OC': 'Optimization',
      'NA': 'Numerical Analysis',
      'DS': 'Dynamical Systems',
      'PR': 'Probability'
    } as const;

    const isValidSubfield = (key: string): key is keyof typeof subfieldMap => {
      return key in subfieldMap;
    };
    
    if (domain && isValidDomain(domain)) {
      keywords.push(domainKeywords[domain]);
    }
    
    if (subfield && isValidSubfield(subfield)) {
      keywords.push(subfieldMap[subfield]);
    }
    
    return keywords;
  }
}

export class ArxivIntegrationService {
  private baseUrl = 'https://export.arxiv.org/api/query';

  async searchPapers(
    query: string,
    maxResults: number = 20,
    start: number = 0
  ): Promise<ArxivPaper[]> {
    const searchUrl = `${this.baseUrl}?search_query=${encodeURIComponent(query)}&start=${start}&max_results=${maxResults}&sortBy=submittedDate&sortOrder=descending`;

    try {
      const response = await fetch(searchUrl);
      
      if (!response.ok) {
        throw new Error(`arXiv API responded with status: ${response.status}`);
      }
      
      const xmlText = await response.text();
      return await this.parseXmlResponse(xmlText);
    } catch (error) {
      console.error('arXiv API error:', error);
      throw new Error('Failed to fetch papers from arXiv');
    }
  }

  async searchMultiplePages(
    query: string,
    totalResults: number = 100,
    resultsPerPage: number = 50
  ): Promise<ArxivPaper[]> {
    const totalPages = Math.ceil(totalResults / resultsPerPage);
    let allPapers: ArxivPaper[] = [];

    for (let page = 0; page < totalPages; page++) {
      const start = page * resultsPerPage;
      try {
        const papers = await this.searchPapers(query, resultsPerPage, start);
        allPapers = allPapers.concat(papers);
        
        // If the number of returned papers is less than requested, there are no more results
        if (papers.length < resultsPerPage) {
          break;
        }
        
        // Add a short delay to avoid sending requests too frequently
        if (page < totalPages - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`Error fetching page ${page + 1}:`, error);
        // Continue with the next page instead of failing completely
        continue;
      }
    }

    // Sort by publication date and remove duplicates
    return this.deduplicatePapers(allPapers);
  }

  private deduplicatePapers(papers: ArxivPaper[]): ArxivPaper[] {
    const seen = new Set<string>();
    return papers
      .filter(paper => {
        if (seen.has(paper.id)) {
          return false;
        }
        seen.add(paper.id);
        return true;
      })
      .sort((a, b) => b.published.getTime() - a.published.getTime());
  }

  private async parseXmlResponse(xmlText: string): Promise<ArxivPaper[]> {
    return new Promise((resolve, reject) => {
      parseString(xmlText, (err: Error | null, result: ArxivFeed) => {
        if (err) {
          reject(err);
          return;
        }

        try {
          const entries = result.feed.entry || [];
          const papers: ArxivPaper[] = entries
            .map((entry: ArxivEntry) => {
              // Check if the necessary fields exist
              if (!entry.id?.[0] || !entry.title?.[0] || !entry.summary?.[0] || !entry.published?.[0]) {
                console.warn('Skipping invalid entry: missing required fields');
                return null;
              }

              // Extract and process the ID
              const idParts = entry.id[0].split('/');
              const idWithVersion = idParts.pop();
              if (!idWithVersion) {
                console.warn('Skipping entry with invalid ID format');
                return null;
              }
              const id = idWithVersion.split('v')[0];

              // Clean the text field
              const title = this.cleanText(entry.title[0]);
              const summary = this.cleanText(entry.summary[0]);
              
              // Handling authors
              const authors = entry.author 
                ? entry.author
                    .map((a: ArxivAuthor) => a.name?.[0])
                    .filter((name): name is string => !!name)
                : [];

              // Handling date
              const published = new Date(entry.published[0]);
              if (isNaN(published.getTime())) {
                console.warn('Skipping entry with invalid date');
                return null;
              }

              // Search PDF links
              const pdfLink = entry.link?.find((link: ArxivLink) => 
                link.$.title === 'pdf' || link.$.href?.includes('/pdf/')
              );
              const pdfUrl = pdfLink?.$.href || `https://arxiv.org/pdf/${id}.pdf`;

              // Extract the main topic and key words
              const subjects = this.extractSubjects(entry);
              const keywords = ArxivKeywordMapper.categoriesToKeywords(subjects);

              return {
                id,
                title,
                authors,
                summary,
                published,
                pdfUrl,
                link: `https://arxiv.org/abs/${id}`,
                subjects,
                keywords,
                source: 'arxiv' as const
              };
            })
            .filter((paper): paper is ArxivPaper => paper !== null);

          resolve(papers);
        } catch (parseError) {
          reject(parseError);
        }
      });
    });
  }

  private cleanText(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
  }

  private extractSubjects(entry: ArxivEntry): string[] {
    const subjects: string[] = [];
    
    if (entry.category) {
      if (Array.isArray(entry.category)) {
        entry.category.forEach((cat: ArxivCategory) => {
          if (cat.$ && cat.$.term) {
            subjects.push(cat.$.term);
          }
        });
      } else if (entry.category.$ && entry.category.$.term) {
        subjects.push(entry.category.$.term);
      }
    }
    
    if (subjects.length === 0) {
      const primaryCategory = entry['arxiv:primary_category'] || entry.primary_category;
      if (primaryCategory) {
        if (Array.isArray(primaryCategory)) {
          primaryCategory.forEach((cat: ArxivCategory) => {
            if (cat.$ && cat.$.term) {
              subjects.push(cat.$.term);
            }
          });
        } else if (primaryCategory.$ && primaryCategory.$.term) {
          subjects.push(primaryCategory.$.term);
        }
      }
    }
    
    return [...new Set(subjects)];
  }

  /**
   * Search papers and return raw data
   */
  async searchPapersOnly(
    query: string,
    maxResults: number = 20,
    start: number = 0
  ): Promise<{ papers: ArxivPaper[], totalResults: number }> {
    const papers = await this.searchPapers(query, maxResults, start);
    return {
      papers,
      totalResults: papers.length
    };
  }

  /**
   * Get a specific paper by arXiv ID
   */
  async getPaperById(arxivId: string): Promise<ArxivPaper | null> {
    try {
      const papers = await this.searchPapers(`id:${arxivId}`, 1, 0);
      return papers[0] || null;
    } catch (error) {
      console.error(`Error fetching paper ${arxivId}:`, error);
      return null;
    }
  }

  /**
   * Get the latest papers from a specific category
   */
  async getPapersByCategory(
    category: string,
    maxResults: number = 20
  ): Promise<ArxivPaper[]> {
    return this.searchPapers(`cat:${category}`, maxResults, 0);
  }

  /**
   * Get papers from multiple categories
   */
  async getPapersByCategories(
    categories: string[],
    maxResults: number = 20
  ): Promise<ArxivPaper[]> {
    const categoryQuery = categories.map(cat => `cat:${cat}`).join(' OR ');
    return this.searchPapers(categoryQuery, maxResults, 0);
  }
}

export const arxivIntegrationService = new ArxivIntegrationService();
