import express from 'express';
import { es } from '../elastic';
import { classifyAndMaybeNotify } from '../aiCategorizer';

const router = express.Router();

// List emails with optional filters
router.get('/', async (req, res) => {
  try {
    const { account, folder, q, page = '1', size = '20' } = req.query as any;
    const must: any[] = [];
    if (account) must.push({ term: { account } });
    if (folder) must.push({ term: { folder } });
    if (q) must.push({ multi_match: { query: q, fields: ['subject^2', 'body', 'from'] } });
    const body: any = must.length ? { bool: { must } } : { match_all: {} };
    const resp = await es.search({ index: 'emails', from: (Number(page) - 1) * Number(size), size: Number(size), query: body });
    const hits = (resp.hits.hits as any[]).map(h => ({ id: h._id, ...(h._source as any) }));
    res.json({ total: (resp.hits.total as any).value || resp.hits.total, hits });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Get single email
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resp = await es.get({ index: 'emails', id });
    res.json({ id: (resp as any)._id, ...( (resp as any)._source ) });
  } catch (e: any) {
    res.status(404).json({ error: 'Not found' });
  }
});

// Mark interested manually
router.post('/:id/mark-interested', async (req, res) => {
  try {
    const { id } = req.params;
    await es.update({ index: 'emails', id, doc: { ai_category: 'Interested' } });
    // run notifier
    await classifyAndMaybeNotify(id);
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Force classify
router.post('/:id/classify', async (req, res) => {
  try {
    const { id } = req.params;
    await classifyAndMaybeNotify(id);
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Simple RAG-style suggested reply (mock)
router.post('/:id/suggest-reply', async (req, res) => {
  try {
    const { id } = req.params;
    const resp = await es.get({ index: 'emails', id });
    const doc = (resp as any)._source as any;
    // For demo, use static product/agenda context and simple template
    const productContext = 'If the lead is interested, share the meeting booking link: https://cal.com/example';
    const suggested = `Thank you for reaching out. I'm available for a technical interview — you can book a slot here: https://cal.com/example

(Email subject: ${doc.subject})`;
    res.json({ suggested, context: productContext });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
