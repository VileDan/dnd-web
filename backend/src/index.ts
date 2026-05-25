import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './models/db';
import authRoutes from './routes/authRoutes';
import characterRoutes from './routes/characterRoutes';
import gameRoutes from './routes/gameRoutes';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/characters', characterRoutes);
app.use('/api/game', gameRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

const start = async () => {
  await initDb();
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
};

start();
