import axios from 'axios';

export async function sendSlackNotification(slackWebhookUrl: string, payload: { subject: string, from: string, id?: string }) {
  try {
    await axios.post(slackWebhookUrl, { text: `*Interested* email from ${payload.from}\nSubject: ${payload.subject}\nID: ${payload.id || ''}` });
  } catch (e: any) {
    console.error('Slack notify error', e?.message || e);
  }
}

export async function sendWebhookNotification(webhookUrl: string, payload: any) {
  try {
    await axios.post(webhookUrl, payload);
  } catch (e: any) {
    console.error('Webhook notify error', e?.message || e);
  }
}
