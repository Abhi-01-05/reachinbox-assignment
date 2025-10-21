import express from 'express';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import accountRoutes from './routes/accountRoutes';
import emailRoutes from './routes/emailRoutes';
import { ensureIndex } from './elastic';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(bodyParser.json());
app.use('/api/accounts', accountRoutes);
app.use('/api/emails', emailRoutes);

app.get('/', (req, res) => res.send('ReachInbox Backend Running'));

ensureIndex().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch(err => {
  console.error('Failed to ensure ES index:', err);
  process.exit(1);
});
