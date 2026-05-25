import { Router } from 'express';
import { sendChatMessage, getChatHistory } from '../controllers/gameController';
import { authenticateToken } from '../middlewares/auth';

const router = Router();

router.use(authenticateToken);

router.post('/chat', sendChatMessage);
router.get('/chat/:characterId', getChatHistory);

export default router;
