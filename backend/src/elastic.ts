import { Client } from '@elastic/elasticsearch';
import dotenv from 'dotenv';

dotenv.config();
export const es = new Client({ node: process.env.ES_URL || 'http://localhost:9200' });

export async function ensureIndex() {
  const exists = await es.indices.exists({ index: 'emails' });
  if (!(exists as any).body && !(exists as any).statusCode === 200) {
    // older client returns differently; check body flag
  }
  try {
    const { body } = await es.indices.exists({ index: 'emails' });
    if (!body) {
      await es.indices.create({
        index: 'emails',
        body: {
          mappings: {
            properties: {
              account: { type: 'keyword' },
              folder: { type: 'keyword' },
              messageId: { type: 'keyword' },
              from: { type: 'text' },
              to: { type: 'text' },
              subject: { type: 'text' },
              body: { type: 'text' },
              snippet: { type: 'text' },
              date: { type: 'date' },
              ai_category: { type: 'keyword' }
            }
          }
        }
      });
      console.log('Created index: emails');
    } else {
      console.log('Index emails exists');
    }
  } catch (err) {
    // For client versions that return differently
    try {
      await es.indices.create({
        index: 'emails',
        body: {
          mappings: {
            properties: {
              account: { type: 'keyword' },
              folder: { type: 'keyword' },
              messageId: { type: 'keyword' },
              from: { type: 'text' },
              to: { type: 'text' },
              subject: { type: 'text' },
              body: { type: 'text' },
              snippet: { type: 'text' },
              date: { type: 'date' },
              ai_category: { type: 'keyword' }
            }
          }
        }
      });
      console.log('Created index (fallback): emails');
    } catch (e) {
      console.error('Error creating index', e);
      throw e;
    }
  }
}
