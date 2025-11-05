import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '~/lib/database.types';
import { ArxivPaper } from './arxiv-integration.service';

export function createPapersService(client: SupabaseClient<Database>) {
  return new PapersService(client);
}

export interface PapersQueryParams {
  page: number;
  limit?: number;
  query?: string;
  topic?: string;
  source?: 'arxiv' | 'other';
  sortBy?: 'published' | 'created_at' | 'title';
  sortOrder?: 'asc' | 'desc';
  accountId?: string; // team id
}

export type PaperWithTopics = Database['public']['Tables']['papers']['Row'] & {
  paper_topic: Array<{
    topic: Database['public']['Tables']['topics']['Row']
  }>
};

export interface PapersResponse {
  data: PaperWithTopics[];
  count: number;
  pageSize: number;
  page: number;
  pageCount: number;
}

class PapersService {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Get the list of papers for topics the user follows
   */
  async getPapers(params: PapersQueryParams): Promise<PapersResponse> {
    const limit = params.limit ?? 20;
    const startOffset = (params.page - 1) * limit;
    const endOffset = startOffset + limit - 1;

    let query = this.client
      .from('papers')
      .select(`
        *,
        paper_topic (
          topic:topics (
            id,
            name,
            description,
            created_at,
            updated_at
          )
        )
      `, { 
        count: 'exact'
      })
      .range(startOffset, endOffset);

    let topicId = params.topic;
    if (params.topic) {
      const { data: topicData } = await this.client
        .from('topics')
        .select('id')
        .eq('name', params.topic)
        .single();
      
      if (topicData) {
        topicId = topicData.id;
      } else {
        topicId = undefined;
      }
    }

    // Apply topic filtering through paper_topic if topic is specified
    if (topicId) {
      query = query.eq('paper_topic.topic_id', topicId);
    }

    // Filter by source
    if (params.source) {
      query = query.eq('source', params.source);
    }

    // Search by title or summary
    if (params.query) {
      query = query.or(`title.ilike.%${params.query}%,summary.ilike.%${params.query}%`);
    }

    // Sorting papers
    const sortBy = params.sortBy ?? 'published';
    const sortOrder = params.sortOrder ?? 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching papers:', error);
      throw error;
    }

    const typedData = (data ?? []) as PaperWithTopics[];

    return {
      data: typedData,
      count: count ?? 0,
      pageSize: limit,
      page: params.page,
      pageCount: Math.ceil((count ?? 0) / limit),
    };
  }

  /**
   * Simplified version - Only fetch basic paper information
   */
  async getBasicPapers(params: PapersQueryParams): Promise<{
    data: Database['public']['Tables']['papers']['Row'][];
    count: number;
    pageSize: number;
    page: number;
    pageCount: number;
  }> {
    const limit = params.limit ?? 20;
    const startOffset = (params.page - 1) * limit;
    const endOffset = startOffset + limit - 1;

    let query = this.client
      .from('papers')
      .select('*', { 
        count: 'exact' 
      })
      .range(startOffset, endOffset);

    // Filter by topic
    if (params.topic) {
      query = query.contains('subjects', [params.topic]);
    }

    // Search by keywords
    if (params.query) {
      query = query.or(`title.ilike.%${params.query}%,summary.ilike.%${params.query}%`);
    }

    // Sorting papers
    const sortBy = params.sortBy ?? 'published';
    const sortOrder = params.sortOrder ?? 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching basic papers:', error);
      throw error;
    }

    return {
      data: data ?? [],
      count: count ?? 0,
      pageSize: limit,
      page: params.page,
      pageCount: Math.ceil((count ?? 0) / limit),
    };
  }

  /**
   * Save a paper to the database and auto-associate with matching topics
   */
  async savePaper(paper: ArxivPaper, userId: string, searchQuery?: string): Promise<PaperWithTopics> {
    // Check if paper already exists by title (case-insensitive)
    const { data: existingPaper } = await this.client
      .from('papers')
      .select('id')
      .eq('title', paper.title)
      .single();

    let paperId: string;

    if (existingPaper) {
      paperId = existingPaper.id;
    } else {
      // Insert new paper
      const { data, error } = await this.client
        .from('papers')
        .insert({
          title: paper.title,
          authors: paper.authors,
          summary: paper.summary,
          published: paper.published.toISOString(),
          pdf_url: paper.pdfUrl,
          link: paper.link,
          subjects: paper.subjects,
          keywords: paper.keywords,
          source: 'arxiv'
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving paper:', error);
        throw error;
      }

      paperId = data.id;
    }

    // Auto-associate paper with relevant topics (including other users' topics)
    await this.autoAssociatePaperWithTopics(paperId, paper, userId, searchQuery);

    // Get the saved paper with topics
    const savedPaper = await this.getPaperById(paperId);
    
    if (!savedPaper) {
      throw new Error(`Failed to retrieve saved paper with ID: ${paperId}`);
    }

    return savedPaper;
  }

  /**
   * Auto-associate paper with relevant topics including other users' topics
   */
  async autoAssociatePaperWithTopics(paperId: string, paper: ArxivPaper, userId: string, searchQuery?: string) {
    // Get all available topics (not just user's followed topics)
    const allTopics = await this.getAllTopics();
    
    if (allTopics.length === 0) {
      console.log('No topics available, skipping auto-association');
      return;
    }

    const associations = [];
    const paperText = `${paper.title} ${paper.summary} ${paper.keywords.join(' ')}`.toLowerCase();
    const searchTerms = searchQuery ? searchQuery.toLowerCase().split(' ') : [];

    for (const topic of allTopics) {
      const topicName = topic.name.toLowerCase();
      
      // Enhanced matching logic:
      // 1. Direct topic name match in paper content
      // 2. Search query matches topic name
      // 3. Keyword/topic similarity
      
      const hasContentMatch = paperText.includes(topicName);
      const hasSearchMatch = searchTerms.some(term => topicName.includes(term) || term.includes(topicName));
      
      if (hasContentMatch || hasSearchMatch) {
        associations.push({
          paper_id: paperId,
          topic_id: topic.id
        });
        console.log(`Auto-associated paper with topic: ${topic.name} (content: ${hasContentMatch}, search: ${hasSearchMatch})`);
      }
    }

    // Also associate with user's followed topics specifically
    const userFollowedTopics = await this.getFollowedTopics(userId);
    for (const topic of userFollowedTopics) {
      const topicName = topic.name.toLowerCase();
      const hasMatch = paperText.includes(topicName) || 
                      searchTerms.some(term => topicName.includes(term));
      
      if (hasMatch && !associations.some(a => a.topic_id === topic.id)) {
        associations.push({
          paper_id: paperId,
          topic_id: topic.id
        });
        console.log(`Auto-associated paper with user's followed topic: ${topic.name}`);
      }
    }

    // Insert associations if any matches found
    if (associations.length > 0) {
      const { error } = await this.client
      .from('paper_topic')
      .upsert(associations, { 
        onConflict: 'paper_id,topic_id',
        ignoreDuplicates: true 
      });

      if (error) {
        console.error('Error auto-associating paper with topics:', error);
      } else {
        console.log(`Auto-associated paper with ${associations.length} topics`);
      }
    } else {
      console.log('No topic matches found for paper:', paper.title);
    }
  }

  /**
   * Search topics by name (for finding existing topics)
   */
  async searchTopics(query: string): Promise<Database['public']['Tables']['topics']['Row'][]> {
    const { data, error } = await this.client
      .from('topics')
      .select('*')
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      .order('name');

    if (error) {
      console.error('Error searching topics:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get or create topic - if topic exists, just return it
   */
  async getOrCreateTopic(name: string, description?: string, userId?: string) {
    // First try to find existing topic
    const { data: existingTopic } = await this.client
      .from('topics')
      .select('*')
      .eq('name', name.trim())
      .single();

    if (existingTopic) {
      return existingTopic;
    }

    // Create new topic if it doesn't exist
    return await this.createTopic(name, description);
  }

  /**
   * Save multiple papers with auto-association
   */
  async savePapers(papers: ArxivPaper[], userId: string, searchQuery?: string): Promise<number> {
    let savedCount = 0;

    const savePromises = papers.map(async (paper) => {
      try {
        await this.savePaper(paper, userId, searchQuery);
        savedCount++;
      } catch (error) {
        console.error(`Error saving paper ${paper.title}:`, error);
        // Continue processing other papers even if one fails
      }
    });

    await Promise.all(savePromises);
    return savedCount;
  }

  /**
   * Get the details of a single paper
   */
  async getPaperById(paperId: string): Promise<PaperWithTopics> {
    const { data, error } = await this.client
      .from('papers')
      .select(`
        *,
        paper_topic (
          topic:topics (
            id,
            name,
            description,
            created_at,
            updated_at
          )
        )
      `)
      .eq('id', paperId)
      .single();

    if (error) {
      console.error('Error fetching paper:', error);
      throw error;
    }

    if (!data) {
      throw new Error(`Paper with ID ${paperId} not found`);
    }

    return data as PaperWithTopics;
  }

  /**
   * Get a paper by its link (replaces arxiv_id)
   */
  async getPaperByLink(link: string) {
    const { data, error } = await this.client
      .from('papers')
      .select('*')
      .eq('link', link)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching paper by link:', error);
      throw error;
    }

    return data;
  }

  /**
   * Check if a paper is already saved by link
   */
  async isPaperSaved(link: string): Promise<boolean> {
    const { data, error } = await this.client
      .from('papers')
      .select('id')
      .eq('link', link)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error checking if paper is saved:', error);
      throw error;
    }

    return !!data;
  }

  /**
   * Delete a paper from the database
   */
  async deletePaper(paperId: string) {
    const { error } = await this.client
      .from('papers')
      .delete()
      .eq('id', paperId);

    if (error) {
      console.error('Error deleting paper:', error);
      throw error;
    }
  }

  /**
   * Get recently used topics/keywords
   */
  async getRecentTopics(limit: number = 8): Promise<string[]> {
    const { data, error } = await this.client
      .from('papers')
      .select('keywords, created_at')
      .not('keywords', 'is', null)
      .order('created_at', { ascending: false })
      .limit(50); // Fetch more records to extract keywords

    if (error) {
      console.error('Error fetching recent topics:', error);
      return [];
    }

    const topicCounts = new Map<string, number>();

    data?.forEach(paper => {
      if (paper.keywords && Array.isArray(paper.keywords)) {
        paper.keywords.forEach(keyword => {
          if (keyword && typeof keyword === 'string' && keyword.trim()) {
            const normalizedKeyword = keyword.trim();
            topicCounts.set(normalizedKeyword, (topicCounts.get(normalizedKeyword) || 0) + 1);
          }
        });
      }
    });

    // Sort by frequency and return top limit keywords
    return Array.from(topicCounts.entries())
      .sort(([, countA], [, countB]) => countB - countA)
      .slice(0, limit)
      .map(([keyword]) => keyword);
  }

  /**
   * Get paper statistics
   */
  async getPapersStats() {
    const { data, error } = await this.client
      .from('papers')
      .select('source, subjects, published');

    if (error) {
      console.error('Error fetching papers stats:', error);
      throw error;
    }

    const totalPapers = data?.length || 0;
    const sources = data?.reduce((acc, paper) => {
      acc[paper.source] = (acc[paper.source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate the number of papers added in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentPapers = data?.filter(paper => 
      new Date(paper.published) > thirtyDaysAgo
    ).length || 0;

    return {
      totalPapers,
      sources,
      recentPapers,
      subjectsCount: data?.reduce((acc, paper) => 
        acc + (paper.subjects?.length || 0), 0
      ) || 0
    };
  }

  /**
   * Update paper information
   */
  async updatePaper(
    paperId: string, 
    updates: Partial<Database['public']['Tables']['papers']['Update']>
  ) {
    const { data, error } = await this.client
      .from('papers')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', paperId)
      .select()
      .single();

    if (error) {
      console.error('Error updating paper:', error);
      throw error;
    }

    return data;
  }

  /**
   * Create a new topic
   */
  async createTopic(name: string, description?: string) {
    const { data, error } = await this.client
      .from('topics')
      .insert({
        name,
        description
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating topic:', error);
      throw error;
    }

    return data;
  }

  /**
   * Get all available topics
   */
  async getAllTopics() {
    const { data, error } = await this.client
      .from('topics')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error fetching topics:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Associate a paper with a topic
   */
  async associatePaperWithTopic(paperId: string, topicId: string) {
    const { data, error } = await this.client
      .from('paper_topic')
      .insert({
        paper_id: paperId,
        topic_id: topicId
      })
      .select()
      .single();

    if (error) {
      console.error('Error associating paper with topic:', error);
      throw error;
    }

    return data;
  }

  /**
   * Remove the association between a paper and a topic
   */
  async removePaperFromTopic(paperId: string, topicId: string) {
    const { error } = await this.client
      .from('paper_topic')
      .delete()
      .eq('paper_id', paperId)
      .eq('topic_id', topicId);

    if (error) {
      console.error('Error removing paper from topic:', error);
      throw error;
    }
  }

  /**
   * Follow a topic for the current user
   */
  async followTopic(topicId: string, accountId: string) {
    const { data, error } = await this.client
      .from('account_topic')
      .insert({
        account_id: accountId,
        topic_id: topicId
      })
      .select()
      .single();

    if (error) {
      console.error('Error following topic:', error);
      throw error;
    }

    return data;
  }

  /**
   * Unfollow a topic for the current user
   */
  async unfollowTopic(topicId: string, accountId: string) {
    const { error } = await this.client
      .from('account_topic')
      .delete()
      .eq('account_id', accountId)
      .eq('topic_id', topicId);

    if (error) {
      console.error('Error unfollowing topic:', error);
      throw error;
    }
  }

  /**
   * Get topics followed by the current user
   */
  async getFollowedTopics(accountId: string) {
    const { data, error } = await this.client
      .from('account_topic')
      .select(`
        topic:topics (*)
      `)
      .eq('account_id', accountId);

    if (error) {
      console.error('Error fetching followed topics:', error);
      throw error;
    }

    return data?.map(item => item.topic) || [];
  }

  /**
   * Get the number of papers for specific topics
   */
  async getTopicPaperCounts(topicIds?: string[]): Promise<Record<string, number>> {
    let query = this.client
      .from('paper_topic')
      .select('topic_id, paper_id');

    if (topicIds && topicIds.length > 0) {
      query = query.in('topic_id', topicIds);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching topic paper counts:', error);
      throw error;
    }

    // Count the number of papers for each topic_id
    const counts: Record<string, number> = {};
    data?.forEach(item => {
      if (item.topic_id) {
        counts[item.topic_id] = (counts[item.topic_id] || 0) + 1;
      }
    });

    return counts;
  }

  /**
   * Get topics along with their paper counts
   */
  async getTopicsWithPaperCounts() {
    const [topics, paperCounts] = await Promise.all([
      this.getAllTopics(),
      this.getTopicPaperCounts()
    ]);

    return topics.map(topic => ({
      ...topic,
      paper_count: paperCounts[topic.id] || 0
    }));
  }

  /**
   * Update team research topic by managing account_topic relationships
   */
  async updateTeamTopic(accountId: string, topicName: string, userId: string) {
    // Validate input
    if (!topicName.trim()) {
      throw new Error('Topic name cannot be empty');
    }
    // Validate that this is a team account
    const { data: account, error: accountError } = await this.client
      .from('accounts')
      .select('is_personal_account')
      .eq('id', accountId)
      .single();

    if (accountError) {
      console.error('Error finding account:', accountError);
      throw new Error('Team not found');
    }

    if (account.is_personal_account) {
      throw new Error('Cannot set topic for personal account');
    }

    // Get or create the topic
    const topic = await this.getOrCreateTopic(topicName.trim());

    // Delete existing topic associations for the team
    const { error: deleteError } = await this.client
      .from('account_topic')
      .delete()
      .eq('account_id', accountId);

    if (deleteError) {
      console.error('Error deleting existing team topics:', deleteError);
      throw deleteError;
    }

    // Create a new topic association for the team
    const { error: insertError } = await this.client
      .from('account_topic')
      .insert({
        account_id: accountId,
        topic_id: topic.id,
        created_at: new Date().toISOString()
      });

    if (insertError) {
      console.error('Error creating team topic association:', insertError);
      throw insertError;
    }

    return { 
      accountId, 
      topic: topicName,
      topicId: topic.id
    };
  }

  /**
   * Get team research topic from account_topic table
   */
  async getTeamTopic(accountId: string): Promise<string> {
    try {
      // Get the topic associated with the team
      const { data: accountTopics, error } = await this.client
        .from('account_topic')
        .select(`
          topic:topics (
            id,
            name,
            description
          )
        `)
        .eq('account_id', accountId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error getting team topic:', error);
        return '';
      }

      if (!accountTopics || accountTopics.length === 0) {
        return '';
      }

      // Return the latest topic name
      return accountTopics?.[0]?.topic?.name || '';

    } catch (error) {
      console.error('Error in getTeamTopic:', error);
      return '';
    }
  }

  /**
   * Get team topic with full topic object
   */
  async getTeamTopicWithDetails(accountId: string) {
    try {
      const { data: accountTopics, error } = await this.client
        .from('account_topic')
        .select(`
          topic:topics (*)
        `)
        .eq('account_id', accountId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error getting team topic details:', error);
        return null;
      }

      return accountTopics?.[0]?.topic || null;

    } catch (error) {
      console.error('Error in getTeamTopicWithDetails:', error);
      return null;
    }
  }

  /**
   * Get papers for a specific team based on account_topic associations
   */
  async getTeamPapers(params: PapersQueryParams & { accountId: string }) {
    const limit = params.limit ?? 20;
    const startOffset = (params.page - 1) * limit;
    const endOffset = startOffset + limit - 1;

    // Get the topic IDs associated with the team
    const { data: accountTopics, error: topicError } = await this.client
      .from('account_topic')
      .select('topic_id')
      .eq('account_id', params.accountId);

    if (topicError) {
      console.error('Error fetching team topics:', topicError);
      throw topicError;
    }

    const teamTopicIds = accountTopics?.map(at => at.topic_id).filter(Boolean) || [];

    let query = this.client
      .from('papers')
      .select(`
        *,
        paper_topic (
          topic:topics (
            id,
            name,
            description,
            created_at,
            updated_at
          )
        )
      `, { 
        count: 'exact'
      })
      .range(startOffset, endOffset);

    // If the team has associated topics, only show papers related to those topics
    if (teamTopicIds.length > 0) {
      const { data: paperIds } = await this.client
        .from('paper_topic')
        .select('paper_id')
        .in('topic_id', teamTopicIds);

      if (paperIds && paperIds.length > 0) {
        const paperIdList = paperIds.map(p => p.paper_id);
        query = query.in('id', paperIdList);
      } else {
        // If the team has no associated topics, return an empty result
        return {
          data: [],
          count: 0,
          pageSize: limit,
          page: params.page,
          pageCount: 0,
        };
      }
    }

    let topicId = params.topic;
    if (params.topic) {
      const { data: topicData } = await this.client
        .from('topics')
        .select('id')
        .eq('name', params.topic)
        .single();
      
      if (topicData) {
        topicId = topicData.id;
      } else {
        topicId = undefined;
      }
    }

    // Filter by specific topic if provided
    if (topicId) {
      query = query.eq('paper_topic.topic_id', topicId);
    }

    // Filter by source
    if (params.source) {
      query = query.eq('source', params.source);
    }

    // Search by title or summary
    if (params.query) {
      query = query.or(`title.ilike.%${params.query}%,summary.ilike.%${params.query}%`);
    }

    // Sorting papers
    const sortBy = params.sortBy ?? 'published';
    const sortOrder = params.sortOrder ?? 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching team papers:', error);
      throw error;
    }

    const typedData = (data ?? []) as PaperWithTopics[];

    return {
      data: typedData,
      count: count ?? 0,
      pageSize: limit,
      page: params.page,
      pageCount: Math.ceil((count ?? 0) / limit),
    };
  }

  /**
   * Save paper for a team and auto-associate with team's topics
   */
  async saveTeamPaper(paper: ArxivPaper, accountId: string, userId: string, searchQuery?: string) {
    // Check team membership
    const { data: membership, error: membershipError } = await this.client
      .from('accounts_memberships')
      .select('account_role')
      .eq('account_id', accountId)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      throw new Error('User is not a member of this team');
    }

    // Check if the paper already exists
    const { data: existingPaper } = await this.client
      .from('papers')
      .select('id')
      .eq('title', paper.title)
      .single();

    let paperId: string;

    if (existingPaper) {
      paperId = existingPaper.id;
    } else {
      // Insert new paper
      const { data, error } = await this.client
        .from('papers')
        .insert({
          title: paper.title,
          authors: paper.authors,
          summary: paper.summary,
          published: paper.published.toISOString(),
          pdf_url: paper.pdfUrl,
          link: paper.link,
          subjects: paper.subjects,
          keywords: paper.keywords,
          source: 'arxiv'
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving team paper:', error);
        throw error;
      }

      paperId = data.id;
    }

    // Get the topics associated with the team
    const { data: teamTopics } = await this.client
      .from('account_topic')
      .select('topic_id')
      .eq('account_id', accountId);

    const teamTopicIds = teamTopics?.map(tt => tt.topic_id) || [];

    // Automatically associate the paper with the team's topics
    if (teamTopicIds.length > 0) {
      const associations = teamTopicIds.map(topicId => ({
        paper_id: paperId,
        topic_id: topicId
      }));

      const { error: associationError } = await this.client
        .from('paper_topic')
        .upsert(associations, {
          onConflict: 'paper_id,topic_id',
          ignoreDuplicates: true
        });

      if (associationError) {
        console.error('Error associating paper with team topics:', associationError);
      }
    }

    // Retrieve the saved paper
    const savedPaper = await this.getPaperById(paperId);
    
    if (!savedPaper) {
      throw new Error(`Failed to retrieve saved team paper with ID: ${paperId}`);
    }

    return savedPaper;
  }
}
