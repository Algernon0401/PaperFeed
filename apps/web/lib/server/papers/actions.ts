'use server';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { createPapersService } from './papers.service';
import { ArxivIntegrationService, type ArxivPaper } from './arxiv-integration.service';
import OpenAI from 'openai';
import { Database } from '~/lib/database.types';

import { getApiClientForAccount } from '~/lib/server/api-keys/api-keys.service';
import { findBestChatApiClient } from '~/lib/server/api-keys/chat-api-key-service';

export interface ResearchTopic {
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

  const client = getSupabaseServerClient<Database>();
  const papersService = createPapersService(client);
  const arxivService = new ArxivIntegrationService();

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    const accountId = user.id;

    const matchingTopics = await papersService.searchTopics(query);
    console.log(`Found ${matchingTopics.length} existing topics matching: ${query}`);

    const papers = await arxivService.searchPapers(query, maxResults);
    
    let savedCount = 0;
    const savedPaperIds: string[] = [];

    for (const paper of papers) {
      try {
        const savedPaper = await papersService.savePaper(paper, user.id, query);
        
        if (savedPaper?.id) { 
          savedPaperIds.push(savedPaper.id);
          savedCount++;
        }
      } catch (error) {
        console.log(`Failed to save paper ${paper.title}:`, error);
      }
    }
    
    if (savedPaperIds.length > 0) {
      console.log(`[Embed Trigger] Calling embedding action for ${savedPaperIds.length} papers for account ${accountId}...`);
      
      generateEmbeddingsForNewPapersAction(accountId, savedPaperIds)
        .then(result => {
          if (result.success) {
            console.log(`[Embed Result] ${result.message}`);
          } else {
            console.error(`[Embed Error] Failed to generate embeddings:`, result.error);
          }
        })
        .catch(err => {
          console.error(`[Embed Call Error] Action failed:`, err);
        });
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
  data?: Partial<ResearchTopic>[];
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
    return { success: true, data: topics as Partial<ResearchTopic>[] };
  } catch (error) {
    console.error('Search topics error:', error);
    return { success: false, error: 'Failed to search topics', data: [] };
  }
}

export async function savePapersBatchAction(
  papers: ArxivPaper[],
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
    const _allTopics = await papersService.getAllTopics();

    for (const paper of papers) {
      try {
        const arxivPaper: ArxivPaper = {
          id: paper.id,
          title: paper.title,
          summary: paper.summary ?? '',
          keywords: paper.keywords,
          authors: paper.authors,
          published: new Date(paper.published),
          pdfUrl: paper.pdf_url ?? '',
          link: paper.link ?? '',
          subjects: paper.subjects,
          source: paper.source as 'arxiv',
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

/**
 * @name upsertTopicWithEmbeddingAction
 * @description Generate and save vectors for topics
 * Use upon create new topics
 */
export async function upsertTopicWithEmbeddingAction(
  name: string,
  description?: string,
): Promise<{ 
  success: boolean; 
  data?: ResearchTopic;
  error?: string; 
  message?: string 
}> {
  const client = getSupabaseServerClient<Database>();
  const papersService = createPapersService(client);

  // Verify User
  const { data: { user } } = await client.auth.getUser();
  if (!user) {
    return { success: false, error: 'User not authenticated' };
  }

  const accountId = user.id;
  const topicText = name.trim();

  // Get OpenAI Client
  let openai: OpenAI;
  try {
    openai = await getApiClientForAccount(accountId); 
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }

  try {
    // Generate Vectors for Topics
    const embeddingResponse = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: topicText,
    });

    const topicEmbedding = embeddingResponse.data?.[0]?.embedding;
    if (!topicEmbedding) {
      throw new Error('Failed to generate embedding for the topic.');
    }

    // Save Vectors
    const { error: topicUpsertError } = await client
      .from('user_topics')
      .upsert(
        { 
          account_id: accountId, 
          topic_text: topicText, 
          topic_embedding: topicEmbedding as unknown as string 
        },
        { onConflict: 'account_id, topic_text' }
      );

    if (topicUpsertError) {
      console.error('Error upserting topic vector:', topicUpsertError);
      throw new Error(`Database error: Failed to save topic vector.`);
    }

    // compatible
    const topic = await papersService.getOrCreateTopic(topicText, description, user.id);
    try {
      await papersService.followTopic(topic.id, user.id);
    } catch (e: unknown) {
      if (e instanceof Error && !e.message?.includes('duplicate key')) {
        console.warn('Failed to link topic in old table structure:', e);
      }
    }

    console.log(`[Auto-Search] Triggering paper search for new topic: ${topicText}`);
    searchAndSavePapersAction(topicText, 20)
      .then(result => {
        if (result.success) {
          console.log(`[Auto-Search] Successfully found ${result.count} papers for topic ${topicText}. (Embedding will follow)`);
        } else {
          console.error(`[Auto-Search] Failed for topic ${topicText}:`, result.error);
        }
      })
      .catch(err => {
        console.error(`[Auto-Search] Error calling searchAndSavePapersAction:`, err);
      });
    
    const researchTopic: ResearchTopic = {
      ...topic,
      paper_count: 0,
      is_followed: true
    };

    return { 
      success: true,
      message: `Topic "${topicText}" saved successfully.`,
      data: researchTopic
    };
  } catch (error) {
    console.error('Upsert Topic Error:', error);
    return { success: false, error: (error as Error).message };
  }
}


/**
 * @name generateEmbeddingsForNewPapersAction
 * @description Generate vectors for papers.
 * Use after got new papers.
 */
export async function generateEmbeddingsForNewPapersAction(
  accountId: string, 
  paperIds: string[]
): Promise<{ 
  success: boolean; 
  message?: string; 
  error?: string;
  processed_count?: number; 
}> {
  
  if (!paperIds || paperIds.length === 0) {
    return { success: false, error: "No paper IDs provided." };
  }
  if (!accountId) {
    return { success: false, error: "No account ID provided." };
  }

  const client = getSupabaseServerClient<Database>();
  let openai: OpenAI;

  // Skip if no key
  try {
    openai = await getApiClientForAccount(accountId);
  } catch (e) {
    const errorMsg = (e as Error).message;
    console.warn(`[Embed Papers] Skipping for account ${accountId}: ${errorMsg}`);
    return { success: true, message: `Skipped: ${errorMsg}` };
  }

  try {
    // Skip papers have vectors already
    const { data: existingVectors, error: checkError } = await client
      .from('paper_vectors')
      .select('paper_id')
      .in('paper_id', paperIds);

    if (checkError) {
      console.error("[Embed Papers] Error checking existing vectors:", checkError);
      throw checkError;
    }

    const existingPaperIds = new Set(existingVectors.map(v => v.paper_id));
    const papersToEmbedIds = paperIds.filter(id => !existingPaperIds.has(id));

    if (papersToEmbedIds.length === 0) {
      return { success: true, message: 'All papers provided were already embedded.' };
    }

    // Get text from database
    const { data: papers, error: paperError } = await client
      .from('papers') 
      .select('id, title, summary, keywords')
      .in('id', papersToEmbedIds);
      
    if (paperError) throw paperError;
    if (!papers || papers.length === 0) {
      return { success: true, message: 'No matching paper records found in database.' };
    }

    // Embedding
    const textsToEmbed: string[] = [];
    const paperIdMap = new Map<number, string>(); // key = text index, value = paper id
    let textIndex = 0;

    for (const paper of papers) {
      const title = paper.title || 'No Title';
      const abstract = paper.summary || 'No Abstract';
      const metadata = (Array.isArray(paper.keywords) ? paper.keywords.join(' ') : (paper.keywords || '')) || 'No Metadata';

      textsToEmbed.push(title, abstract, metadata);
      
      paperIdMap.set(textIndex, paper.id);     // title
      paperIdMap.set(textIndex + 1, paper.id); // abstract
      paperIdMap.set(textIndex + 2, paper.id); // metadata
      textIndex += 3;
    }

    // Use model
    const embeddingResponse = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: textsToEmbed,
    });

    const embeddings = embeddingResponse.data;
    if (!embeddings || embeddings.length === 0) {
        throw new Error('OpenAI API returned no embeddings.');
    }

    type GroupedVectorEntry = {
      paper_id: string;
      generated_by_account_id: string;
      title_embedding?: string | null;
      abstract_embedding?: string | null;
      metadata_embedding?: string | null;
    };

    const groupedEmbeddings: Record<string, GroupedVectorEntry> = {};

    for (let i = 0; i < embeddings.length; i++) {
      const paperId = paperIdMap.get(i);
      const currentEmbeddingObject = embeddings[i];

      if (!paperId || !currentEmbeddingObject || !currentEmbeddingObject.embedding) {
        console.warn(`[Embed Papers] Skipping embedding at index ${i}, missing data.`);
        continue; // skip bad embedding data
      }

      const embeddingValue = currentEmbeddingObject.embedding; 

      if (!groupedEmbeddings[paperId]) {
        groupedEmbeddings[paperId] = {
          paper_id: paperId,
          generated_by_account_id: accountId,
        };
      }
      
      const typeIndex = i % 3;
      if (typeIndex === 0) {
        groupedEmbeddings[paperId].title_embedding = embeddingValue as unknown as string;
      } else if (typeIndex === 1) {
        groupedEmbeddings[paperId].abstract_embedding = embeddingValue as unknown as string;
      } else {
        groupedEmbeddings[paperId].metadata_embedding = embeddingValue as unknown as string;
      }
    }
    
    const vectorsToInsert = Object.values(groupedEmbeddings);

    // save
    const { error: insertError } = await client
      .from('paper_vectors')
      .insert(vectorsToInsert);
      
    if (insertError) {
      if (insertError.code !== '23505') { // ignore UNIQUE err
        console.error('[Embed Papers] Error inserting paper vectors:', insertError);
        throw insertError;
      } else {
         console.warn('[Embed Papers] A paper vector insert conflicted, likely already processed.');
      }
    }
    
    return { success: true, message: `Successfully embedded ${vectorsToInsert.length} new papers.`, processed_count: vectorsToInsert.length };

  } catch (error) {
    console.error('Paper Embedding Error:', error);
    return { success: false, error: (error as Error).message };
  }
}

function parseEmbedding(embedding: unknown): number[] {
  if (Array.isArray(embedding)) {
    return embedding as number[];
  }
  if (typeof embedding === 'string') {
    try {
      return JSON.parse(embedding) as number[];
    } catch (e) {
      console.error('Failed to parse embedding string:', e);
      return [];
    }
  }
  return [];
}

function averageEmbeddings(embeddings: number[][]): number[] {
  const dim = embeddings?.[0]?.length;

  if (!embeddings || embeddings.length === 0 || !dim) {
    // text-embedding-3-small lenth = 1536
    return new Array(1536).fill(0); 
  }
  
  const avg = new Array(dim).fill(0);
  
  for (const vec of embeddings) {
    if (vec.length !== dim) continue; 
    for (let i = 0; i < dim; i++) {
      avg[i] += vec[i];
    }
  }
  
  for (let i = 0; i < dim; i++) {
    avg[i] /= embeddings.length;
  }
  
  return avg;
}

export async function getRankedPaperFeedAction(
  params: {
    weights: {
      title: number;
      abstract: number;
      metadata: number;
    };
    limit?: number;
    page?: number;
    threshold?: number;
  }
): Promise<{ 
  success: boolean; 
  data?: Record<string, unknown>[]; 
  error?: string;
  count?: number;
  pageSize?: number;
  page?: number;
  pageCount?: number;
}> {
  
  const pageSize = params.limit ?? 20;
  const page = params.page ?? 1;
  const offset = (page - 1) * pageSize;
  const { weights, threshold = 0.1 } = params;
  
  const client = getSupabaseServerClient<Database>();

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    const accountId = user.id;
    const { data: topics, error: topicsError } = await client
      .from('user_topics')
      .select('topic_embedding')
      .eq('account_id', accountId)
      .not('topic_embedding', 'is', null);
    if (topicsError) throw topicsError;
    if (!topics || topics.length === 0) {
      return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 }; 
    }
    const topicEmbeddings = topics.map(t => parseEmbedding(t.topic_embedding)).filter(vec => vec.length > 0);
    if (topicEmbeddings.length === 0) {
        return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 }; 
    }
    const avgQueryVector = averageEmbeddings(topicEmbeddings);

    const { data: rankedPaperLinks, error: rpcError } = await client
      .rpc('match_papers_weighted', {
        query_embedding: avgQueryVector as unknown as string,
        title_weight: weights.title,
        abstract_weight: weights.abstract,
        metadata_weight: weights.metadata,
        match_threshold: threshold,
        page_limit: pageSize,
        page_offset: offset
      });

    if (rpcError) {
      console.error('Error calling RPC match_papers_weighted:', rpcError);
      throw new Error('Failed to rank papers.');
    }
    if (!rankedPaperLinks || rankedPaperLinks.length === 0) {
      return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 };
    }
    const totalCount = rankedPaperLinks[0]?.total_count || 0;
    const pageCount = Math.ceil(totalCount / pageSize);
    const paperIds = rankedPaperLinks.map(p => p.paper_id);
    const { data: papers, error: paperError } = await client
      .from('papers')
      .select(`
        id, title, summary, authors, published, pdf_url,
        link, keywords, subjects
      `)
      .in('id', paperIds);
    if (paperError) throw paperError;
    if (!papers) return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 };
    const papersById = new Map(papers.map(p => [p.id, p]));
    const sortedPapers = rankedPaperLinks
      .map(link => papersById.get(link.paper_id))
      .filter((paper): paper is Exclude<typeof paper, undefined> => !!paper);

    return { 
      success: true, 
      data: sortedPapers,
      count: Number(totalCount),
      pageSize: pageSize,
      page: page,
      pageCount: pageCount
    };
  } catch (error) {
    console.error('Get Ranked Paper Feed Error:', error);
    return { 
      success: false, 
      error: (error as Error).message,
      data: [], count: 0, pageSize: pageSize, page: 1, pageCount: 0
    };
  }
}

/**
 * @name getRankedPapersForTopicAction
 * @description Get ranked papers related to one topic (with paging)
 */
export async function getRankedPapersForTopicAction(
  params: {
    topicName: string;
    weights: {
      title: number;
      abstract: number;
      metadata: number;
    };
    limit?: number;
    page?: number;
  }
): Promise<{ 
  success: boolean; 
  data?: Record<string, unknown>[]; 
  error?: string;
  count?: number;
  pageSize?: number;
  page?: number;
  pageCount?: number;
}> {
  
  const pageSize = params.limit ?? 20;
  const page = params.page ?? 1;
  const offset = (page - 1) * pageSize;
  const { weights, topicName } = params;
  
  const client = getSupabaseServerClient<Database>();

  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }
    
    const accountId = user.id; 

    const { data: topic, error: topicError } = await client
      .from('user_topics')
      .select('topic_embedding')
      .eq('account_id', accountId)
      .eq('topic_text', topicName)
      .not('topic_embedding', 'is', null)
      .single(); 

    if (topicError || !topic || !topic.topic_embedding) {
      console.error(`Failed to find valid topic embedding for: ${topicName}`, topicError);
      return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 }; 
    }

    const queryVector = parseEmbedding(topic.topic_embedding);
    
    if (queryVector.length === 0) {
      console.error(`Parsed embedding is empty for topic: ${topicName}`);
      return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 };
    }

    const { data: rankedPaperLinks, error: rpcError } = await client
      .rpc('match_papers_weighted', {
        query_embedding: queryVector as unknown as string,
        title_weight: weights.title,
        abstract_weight: weights.abstract,
        metadata_weight: weights.metadata,
        match_threshold: 0.2,
        page_limit: pageSize,
        page_offset: offset
      });

    if (rpcError) {
      console.error('Error calling RPC match_papers_weighted:', rpcError);
      throw new Error('Failed to rank papers.');
    }

    if (!rankedPaperLinks || rankedPaperLinks.length === 0) {
      return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 };
    }

    const totalCount = rankedPaperLinks[0]?.total_count || 0;
    const pageCount = Math.ceil(totalCount / pageSize);
    const paperIds = rankedPaperLinks.map(p => p.paper_id);

    const { data: papers, error: paperError } = await client
      .from('papers')
      .select(`
        id, title, summary, authors, published, pdf_url,
        link, keywords, subjects
      `)
      .in('id', paperIds);

    if (paperError) throw paperError;
    if (!papers) return { success: true, data: [], count: 0, pageSize, page: 1, pageCount: 0 };

    const papersById = new Map(papers.map(p => [p.id, p]));
    const sortedPapers = rankedPaperLinks
      .map(link => papersById.get(link.paper_id))
      .filter((paper): paper is Exclude<typeof paper, undefined> => !!paper);

    return { 
      success: true, 
      data: sortedPapers,
      count: Number(totalCount),
      pageSize: pageSize,
      page: page,
      pageCount: pageCount
    };

  } catch (error) {
    console.error('Get Ranked Papers for Topic Error:', error);
    return { 
      success: false, 
      error: (error as Error).message,
      data: [],
      count: 0,
      pageSize: pageSize,
      page: 1,
      pageCount: 0
    };
  }
}

/**
 * @name generateDailyDigestAction
 * @description Generate delivery summery for one user.
 */
export async function generateDailyDigestAction(
  accountId: string,
  userDisplayName: string,
): Promise<{
  success: boolean;
  aiSummaryMarkdown?: string;
  papers?: { title: string; link: string | null }[];
  error?: string;
  message?: string;
}> {
  const client = getSupabaseServerClient<Database>();
  
  const weights = { title: 0.5, abstract: 0.3, metadata: 0.2 };
  const threshold = 0.1;

  try {
    const rankedFeed = await getRankedPaperFeedAction({
      weights: weights,
      limit: 5,
      page: 1,
      threshold
    });

    if (!rankedFeed.success || !rankedFeed.data || rankedFeed.data.length === 0) {
      return { success: true, message: 'No relevant papers found today.' };
    }

    const { data: topics, error: topicsError } = await client
      .from('user_topics')
      .select('topic_text')
      .eq('account_id', accountId);
    
    if (topicsError) throw topicsError;
    
    const topicList = topics?.map(t => t.topic_text).join(', ') || 'general research';

    const { client: openai, model } = await findBestChatApiClient(accountId);

    const systemPrompt = `You are an expert research assistant platform writing a concise daily email digest for a busy professional.
The user is interested in these topics: ${topicList}.
Your name is "Daily Paper Team".

Task:
You will be given 5 papers, each with a title and an abstract.
For each paper, write a 1-2 sentence summary explaining *why* it is relevant to the user's topics.

Constraints:
1. Your response MUST be in English, formatted as a friendly and engaging email body using Markdown.
2. Start directly with "Hi ${userDisplayName},".
3. Do NOT include a subject line.
4. Do NOT include any closing offers for help (e.g., DO NOT say "Feel free to reach out", "Let me know if you need more insight", etc.).
5. Simply end the email with "Happy reading," or "Best regards," followed by your name.`;

    const papersInput = rankedFeed.data.map((paper, index) => 
      `Paper ${index + 1}:
Title: ${paper.title}
Abstract: ${paper.summary}`
    ).join('\n\n');

    const response = await openai.chat.completions.create({
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: papersInput },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    });

    const aiSummaryMarkdown = response.choices[0]?.message?.content;

    if (!aiSummaryMarkdown) {
      throw new Error('AI failed to generate a summary.');
    }

    const paperLinks = rankedFeed.data.map(paper => ({
      title: paper.title as string,
      link: paper.link as string | null, 
    }));

    return {
      success: true,
      aiSummaryMarkdown: aiSummaryMarkdown,
      papers: paperLinks,
    };

  } catch (error) {
    console.error(`[Digest Gen Error] Failed for account ${accountId}:`, error);
    return { success: false, error: (error as Error).message };
  }
}