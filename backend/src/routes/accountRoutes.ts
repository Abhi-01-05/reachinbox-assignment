import express from 'express';
import { addAccount, startSync } from '../imapSync';

const router = express.Router();

// Add account
router.post('/', async (req, res) => {
  try {
    const { accountId, host, port, secure, user, pass } = req.body;
    if (!accountId || !host || !port || !user || !pass) return res.status(400).json({ error: 'Missing fields' });
    await addAccount(accountId, { host, port, secure: !!secure, user, pass });
    res.json({ ok: true, accountId });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Start sync
router.post('/:accountId/start', async (req, res) => {
  try {
    const { accountId } = req.params;
    await startSync(accountId);
    res.json({ ok: true, accountId });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
