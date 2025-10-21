import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { es } from './elastic';
import { classifyAndMaybeNotify } from './aiCategorizer';

// In-memory accounts store for demo. In production, persist this.
export const accounts: Record<string, any> = {};
export const imapClients: Record<string, ImapFlow> = {};

export async function addAccount(accountId: string, config: any) {
  accounts[accountId] = config;
}

export async function startSync(accountId: string) {
  const conf = accounts[accountId];
  if (!conf) throw new Error('Account not found');

  const client = new ImapFlow({
    host: conf.host,
    port: conf.port,
    secure: conf.secure,
    auth: { user: conf.user, pass: conf.pass }
  });

  imapClients[accountId] = client;

  client.on('error', err => console.error('IMAP error', err));

  await client.connect();

  // Open INBOX and fetch last 30 days
  const mailbox = 'INBOX';
  await client.mailboxOpen(mailbox);

  const since = new Date();
  since.setDate(since.getDate() - 30);
  const sinceStr = since.toISOString().split('T')[0];

  // Search SINCE date — imapflow `search` accepts sequence or criteria array
  const seqs = await client.search(['SINCE', sinceStr]);
  for (const seq of seqs) {
    try {
      const msg = await client.fetchOne(seq, { source: true });
      if (!msg || !msg.source) continue;
      const parsed = await simpleParser(msg.source as Buffer);
      await indexEmail(accountId, mailbox, parsed);
    } catch (e) {
      console.warn('Error fetching message', e);
    }
  }

  // IDLE - listen for new mail
  client.on('mail', async () => {
    console.log('New mail event for', accountId);
    try {
      const unseen = await client.search(['UNSEEN']);
      for (const seq of unseen) {
        const m = await client.fetchOne(seq, { source: true });
        if (!m || !m.source) continue;
        const parsed = await simpleParser(m.source as Buffer);
        await indexEmail(accountId, mailbox, parsed);
      }
    } catch (e) {
      console.warn('Error handling new mail', e);
    }
  });

  console.log(`Started sync for ${accountId}`);
}

async function indexEmail(accountId: string, folder: string, parsed: any) {
  const id = parsed.messageId || `${accountId}-${parsed.date?.toISOString() || Date.now()}`;
  try {
    await es.index({
      index: 'emails',
      id,
      document: {
        account: accountId,
        folder,
        messageId: parsed.messageId,
        from: parsed.from?.text || '',
        to: parsed.to?.text || '',
        subject: parsed.subject || '',
        body: parsed.text || parsed.html || '',
        snippet: (parsed.text || '').slice(0, 300),
        date: parsed.date || new Date(),
        ai_category: null
      }
    });
    // classify and possibly notify
    await classifyAndMaybeNotify(id);
  } catch (e) {
    console.error('Error indexing email', e);
  }
}
