'use server';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { createPapersService } from './papers.service';
import { ArxivIntegrationService } from './arxiv-integration.service';

interface ResearchTopic {
  id: string;
  name: string;
  description: string | null;
  created_at: string | null;
  updated_at: string | null;
  paper_count: number;
  is_followed: boolean;
}

export async function searchAndSavePapersAction(
  query: string,
  maxResults: number = 20
): Promise<{
  success: boolean;
  count?: number;
  error?: string;
}> {
  if (!query) {
    return { success: false, error: 'Missing required parameters' };
  }

  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);
  const arxivService = new ArxivIntegrationService();

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    // Search for existing topics that match the query
    const matchingTopics = await papersService.searchTopics(query);
    console.log(`Found ${matchingTopics.length} existing topics matching: ${query}`);

    const papers = await arxivService.searchPapers(query, maxResults);
    
    let savedCount = 0;
    for (const paper of papers) {
      try {
        // Pass user ID and search query to enable better topic matching
        await papersService.savePaper(paper, user.id, query);
        savedCount++;
      } catch (error) {
        console.log(`Failed to save paper ${paper.title}:`, error);
      }
    }
    
    return { 
      success: true, 
      count: savedCount
    };
  } catch (error) {
    console.error('Search and save error:', error);
    return { 
      success: false, 
      error: 'Failed to search and save papers' 
    };
  }
}

export async function getPapersAction(
  page: number = 1, 
  query?: string, 
  topic?: string, 
  source?: 'arxiv' | 'other',
  sortBy?: 'published' | 'created_at' | 'title',
  sortOrder?: 'asc' | 'desc'
) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    return await papersService.getPapers({
      page,
      query,
      topic,
      source,
      sortBy,
      sortOrder,
      limit: 20
    });
  } catch (error) {
    console.error('Get papers error:', error);
    return {
      data: [],
      count: 0,
      pageSize: 20,
      page: 1,
      pageCount: 0
    };
  }
}

export async function followTopicAction(topicId: string) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    await papersService.followTopic(topicId, user.id);
    return { success: true };
  } catch (error) {
    console.error('Follow topic error:', error);
    return { success: false, error: 'Failed to follow topic' };
  }
}

export async function unfollowTopicAction(topicId: string) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    await papersService.unfollowTopic(topicId, user.id);
    return { success: true };
  } catch (error) {
    console.error('Unfollow topic error:', error);
    return { success: false, error: 'Failed to unfollow topic' };
  }
}

export async function getFollowedTopicsAction() {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    const topics = await papersService.getFollowedTopics(user.id);
    return { success: true, data: topics };
  } catch (error) {
    console.error('Get followed topics error:', error);
    return { success: false, error: 'Failed to get followed topics', data: [] };
  }
}

export async function getUserTopicsAction(): Promise<{
  success: boolean;
  data?: ResearchTopic[];
  error?: string;
}> {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    const { data: accountTopics, error: accountError } = await client
      .from('account_topic')
      .select('topic_id')
      .eq('account_id', user.id);

    if (accountError) {
      throw accountError;
    }

    if (!accountTopics || accountTopics.length === 0) {
      return { success: true, data: [] };
    }

    const topicIds = accountTopics.map(at => at.topic_id);
    const { data: topics, error: topicsError } = await client
      .from('topics')
      .select('*')
      .in('id', topicIds);

    if (topicsError) {
      throw topicsError;
    }

    const paperCounts = await papersService.getTopicPaperCounts(topicIds);
    const researchTopics: ResearchTopic[] = (topics || []).map(topic => ({
      ...topic,
      paper_count: paperCounts[topic.id] || 0,
      is_followed: true
    }));

    return { success: true, data: researchTopics };
  } catch (error) {
    console.error('Get user topics error:', error);
    return { 
      success: false, 
      error: 'Failed to get user topics',
      data: []
    };
  }
}

export async function createTopicAction(name: string, description?: string) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Use getOrCreateTopic to handle existing topics
    const topic = await papersService.getOrCreateTopic(name.trim(), description, user.id);

    try {
      await papersService.followTopic(topic.id, user.id);
    } catch (error) {
      if (error instanceof Error) {
        const isDuplicateError = error.message.includes('duplicate key');
        if (!isDuplicateError) {
          throw error;
        }
      } else {
        throw error;
      }
    }
    
    return { success: true, data: topic };
  } catch (error) {
    console.error('Create topic error:', error);
    return { success: false, error: 'Failed to create topic' };
  }
}

export async function getAllTopicsAction() {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const topics = await papersService.getAllTopics();
    return { success: true, data: topics };
  } catch (error) {
    console.error('Get all topics error:', error);
    return { success: false, error: 'Failed to get topics', data: [] };
  }
}

export async function searchTopicsAction(query: string): Promise<{
  success: boolean;
  data?: any[];
  error?: string;
}> {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated', data: [] };
    }

    const topics = await papersService.searchTopics(query);
    return { success: true, data: topics };
  } catch (error) {
    console.error('Search topics error:', error);
    return { success: false, error: 'Failed to search topics', data: [] };
  }
}

export async function savePapersBatchAction(
  papers: any[],
  userId: string,
  searchQuery?: string
): Promise<{
  success: boolean;
  count?: number;
  error?: string;
}> {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    const savedCount = await papersService.savePapers(papers, user.id, searchQuery);
    return { 
      success: true, 
      count: savedCount
    };
  } catch (error) {
    console.error('Save papers batch error:', error);
    return { 
      success: false, 
      error: 'Failed to save papers batch' 
    };
  }
}

export async function batchAssociatePapersWithTopicsAction(): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    const { data: papers } = await client
      .from('papers')
      .select('*')
      .limit(1000);

    if (!papers || papers.length === 0) {
      return { success: true, message: 'No papers to process' };
    }

    let processedCount = 0;
    const allTopics = await papersService.getAllTopics();

    for (const paper of papers) {
      try {
        const arxivPaper: any = {
          title: paper.title,
          summary: paper.summary,
          keywords: paper.keywords,
          authors: paper.authors,
          published: new Date(paper.published),
          pdfUrl: paper.pdf_url,
          link: paper.link,
          subjects: paper.subjects,
          source: paper.source
        };

        await papersService.autoAssociatePaperWithTopics(paper.id, arxivPaper, user.id);
        processedCount++;
      } catch (error) {
        console.error(`Error processing paper ${paper.id}:`, error);
      }
    }

    return { 
      success: true, 
      message: `Processed ${processedCount} papers and associated with topics` 
    };
  } catch (error) {
    console.error('Batch associate papers error:', error);
    return { 
      success: false, 
      error: 'Failed to batch associate papers with topics' 
    };
  }
}

export async function updateTeamTopicAction(accountSlug: string, topicName: string) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    const { data: accountData, error: accountError } = await client
      .from('accounts')
      .select('id, is_personal_account')
      .eq('slug', accountSlug)
      .single();

    if (accountError || !accountData) {
      return { success: false, error: 'Team not found' };
    }

    const accountId = accountData.id;

    const { data: membership, error: membershipError } = await client
      .from('accounts_memberships')
      .select('account_role')
      .eq('account_id', accountId)
      .eq('user_id', user.id)
      .single();

    if (membershipError || !membership) {
      return { success: false, error: 'User is not a member of this team' };
    }

    if (membership.account_role !== 'owner') {
      return { success: false, error: 'Only team owner can update research topic' };
    }

    if (accountData.is_personal_account) {
      return { success: false, error: 'Cannot set topic for personal account' };
    }

    await papersService.updateTeamTopic(accountId, topicName, user.id);

    return {
      success: true,
      message: 'Team research topic update successful'
    };

  } catch (error) {
    console.error('Update team topic error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update team topic'
    };
  }
}

export async function getTeamTopicAction(accountSlug: string) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated', data: '' };
    }

    const { data: accountData, error: accountError } = await client
      .from('accounts')
      .select('id')
      .eq('slug', accountSlug)
      .single();

    if (accountError || !accountData) {
      return { success: false, error: 'Team not found', data: '' };
    }

    const accountId = accountData.id;

    const { data: membership } = await client
      .from('accounts_memberships')
      .select('account_role')
      .eq('account_id', accountId)
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return { success: false, error: 'User is not a member of this team', data: '' };
    }

    const topic = await papersService.getTeamTopic(accountId);
    return { success: true, data: topic };

  } catch (error) {
    console.error('Get team topic error:', error);
    return { success: false, error: 'Failed to get team topic', data: '' };
  }
}

export async function getTeamPapersAction(
  accountSlug: string,
  page: number = 1, 
  query?: string, 
  topic?: string, 
  source?: 'arxiv' | 'other',
  sortBy?: 'published' | 'created_at' | 'title',
  sortOrder?: 'asc' | 'desc'
) {
  const client = getSupabaseServerClient();
  const papersService = createPapersService(client);

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    const { data: accountData, error: accountError } = await client
      .from('accounts')
      .select('id')
      .eq('slug', accountSlug)
      .single();

    if (accountError || !accountData) {
      throw new Error('Team not found');
    }

    const accountId = accountData.id;

    const { data: membership } = await client
      .from('accounts_memberships')
      .select('account_role')
      .eq('account_id', accountId)
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      throw new Error('User is not a member of this team');
    }

    return await papersService.getTeamPapers({
      accountId,
      page,
      query,
      topic,
      source,
      sortBy,
      sortOrder,
      limit: 20
    });
  } catch (error) {
    console.error('Get team papers error:', error);
    return {
      data: [],
      count: 0,
      pageSize: 20,
      page: 1,
      pageCount: 0
    };
  }
}
