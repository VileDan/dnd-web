import { Router } from 'express';
import { getCharacters, getCharacter, createCharacter, updateCharacter, deleteCharacter } from '../controllers/characterController';
import { authenticateToken } from '../middlewares/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', getCharacters);
router.get('/:id', getCharacter);
router.post('/', createCharacter);
router.put('/:id', updateCharacter);
router.delete('/:id', deleteCharacter);

export default router;
