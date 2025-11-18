'use server';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import OpenAI from 'openai';
import { Database } from '~/lib/database.types';
import { decrypt } from '~/lib/server/api-keys/encryption';

const CHAT_MODEL_PREFERENCE_LIST: string[] = [
  'gpt-4o-mini',
  'gpt-5-mini',
  'gpt-4.1-mini',
  'o4-mini',
  'o3-mini',
  'o1-mini',
];

/**
 * @name findBestChatApiClient
 * @description Return a valid API Key and an available model
 * @param accountId
 * @returns { client: OpenAI, model: string }
 */
export async function findBestChatApiClient(accountId: string) {
  const client = getSupabaseServerClient<Database>();

  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) {
    throw new Error('ENCRYPTION_KEY is not set.');
  }

  const { data: keyConfigs, error: keysError } = await client
    .from('openai_api_configs')
    .select('api_key, custom_api_url, allowed_models')
    .eq('account_id', accountId)
    .eq('status', 'active')
    .order('priority', { ascending: true })
    .order('created_at', { ascending: true });

  if (keysError) {
    console.error(`[Chat Service] Error fetching keys:`, keysError);
    throw new Error('Failed to fetch API keys.');
  }

  if (!keyConfigs || keyConfigs.length === 0) {
    throw new Error('No active API keys found for this account.');
  }

  for (const keyConfig of keyConfigs) {
    const allowedModels = keyConfig.allowed_models ?? [];
    const allowedModelSet = new Set(allowedModels);

    for (const preferredModel of CHAT_MODEL_PREFERENCE_LIST) {
      if (allowedModelSet.has(preferredModel)) {
        console.log(`[Chat Service] Found matching model: ${preferredModel}`);
        
        if (!keyConfig.api_key) {
          // shouldn't happen
          console.warn(`[Chat Service] Key for model ${preferredModel} is empty.`);
          break;
        }

        let decryptedApiKey: string;
        try {
          decryptedApiKey = decrypt(keyConfig.api_key, encryptionKey);
        } catch (e) {
          console.error(`[Chat Service] Key decryption failed. Skipping key.`, e);
          break;
        }

        const baseUrlForLibrary = (
          keyConfig.custom_api_url ?? 'https://api.openai.com'
        ).replace(/\/$/, '');

        return {
          client: new OpenAI({
            apiKey: decryptedApiKey,
            baseURL: baseUrlForLibrary || undefined,
          }),
          model: preferredModel,
        };
      }
    }
  }

  throw new Error('No active API key with permission for a required chat model was found.');
}