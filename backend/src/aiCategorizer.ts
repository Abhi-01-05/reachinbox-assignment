import { es } from './elastic';
import axios from 'axios';
import dotenv from 'dotenv';
import { sendSlackNotification, sendWebhookNotification } from './slackWebhook';

dotenv.config();

const OPENAI_KEY = process.env.OPENAI_API_KEY;

export async function classifyAndMaybeNotify(docId: string) {
  // fetch email from ES
  try {
    const res = await es.get({ index: 'emails', id: docId });
    const doc = (res as any)._source as any;
    if (!doc) return;

    const label = await classify(doc.subject, doc.body);

    await es.update({ index: 'emails', id: docId, doc: { ai_category: label } });

    if (label === 'Interested') {
      // notify Slack and webhook
      const slackUrl = process.env.SLACK_WEBHOOK_URL;
      const webhookUrl = process.env.WEBHOOK_SITE_URL;
      const payload = { subject: doc.subject, from: doc.from, id: docId };
      if (slackUrl) await sendSlackNotification(slackUrl, payload);
      if (webhookUrl) await sendWebhookNotification(webhookUrl, payload);
    }
  } catch (e) {
    console.error('Error in classifyAndMaybeNotify', e);
  }
}

async function classify(subject: string, body: string) {
  // If OpenAI key present, use OpenAI classification prompt; otherwise fallback to rule-based.
  if (OPENAI_KEY) {
    try {
      const prompt = `Classify the following email into one of: Interested, Meeting Booked, Not Interested, Spam, Out of Office

Subject: ${subject}

Body: ${body}

Return only the label.`;
      const resp = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 12
      }, { headers: { Authorization: `Bearer ${OPENAI_KEY}` } });
      const label = resp.data.choices[0].message.content.trim();
      return sanitizeLabel(label);
    } catch (e: any) {
      console.warn('OpenAI error, falling back to rule-based', e?.message || e);
    }
  }
  // rule-based fallback
  const text = (subject + ' ' + body).toLowerCase();
  if (/spam|unsubscribe|viagra|free/i.test(text)) return 'Spam';
  if (/out of office|away from the office|auto-reply/i.test(text)) return 'Out of Office';
  if (/congrat|shortlist|interview|we would like to meet|available for interview/i.test(text)) return 'Interested';
  if (/not interested|no thanks|no longer|unsubscribe/i.test(text)) return 'Not Interested';
  // default
  return 'Interested';
}

function sanitizeLabel(label: string) {
  const allowed = ['Interested', 'Meeting Booked', 'Not Interested', 'Spam', 'Out of Office'];
  const cleaned = label.split(/\n|\.|,/)[0].trim();
  if (allowed.includes(cleaned)) return cleaned;
  // try to map some common variants
  if (/interested/i.test(cleaned)) return 'Interested';
  if (/meeting/i.test(cleaned) || /booked/i.test(cleaned)) return 'Meeting Booked';
  if (/not interested|no thanks/i.test(cleaned)) return 'Not Interested';
  if (/out of office|away/i.test(cleaned)) return 'Out of Office';
  if (/spam/i.test(cleaned)) return 'Spam';
  return 'Interested';
}
