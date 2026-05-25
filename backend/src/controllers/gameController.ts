import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { run, get, all } from '../models/db';
import { generateDMResponse } from '../services/aiService';

export const sendChatMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  const { characterId, message, rollResult } = req.body;

  if (!characterId || !message) {
    res.status(400).json({ error: 'characterId and message are required' });
    return;
  }

  try {
    // 1. Get character
    const character = await get('SELECT * FROM characters WHERE id = ? AND user_id = ?', [characterId, req.user!.id]);
    if (!character) {
      res.status(404).json({ error: 'Character not found' });
      return;
    }
    character.inventory = JSON.parse(character.inventory);

    // 2. Get history
    const history = await all('SELECT role, content FROM chat_history WHERE character_id = ? ORDER BY id ASC LIMIT 20', [characterId]);

    // 3. Save user message
    let fullUserMessage = message;
    if (rollResult) {
      fullUserMessage += ` (Roll result: ${rollResult})`;
    }

    await run('INSERT INTO chat_history (character_id, role, content) VALUES (?, ?, ?)', [characterId, 'user', fullUserMessage]);

    // 4. Generate AI response
    // For local dev without a valid key, mock the response if needed, but we'll try the real API first if key exists.
    let aiResponse;
    if (process.env.GEMINI_API_KEY) {
       aiResponse = await generateDMResponse(history, character, fullUserMessage);
    } else {
       // Mock response
       aiResponse = {
         message: "The door is locked. You'll need to break it down.",
         diceRollTrigger: { reason: "Break the door", dice: "d20", modifierStat: "strength" }
       };
    }

    // 5. Apply state changes (HP, Inventory) if any
    let inventory = character.inventory;
    let hp = character.hp;
    let updated = false;

    if (aiResponse.hpUpdate) {
      hp += aiResponse.hpUpdate;
      if (hp > character.max_hp) hp = character.max_hp;
      if (hp < 0) hp = 0;
      updated = true;
    }

    if (aiResponse.inventoryUpdate && Array.isArray(aiResponse.inventoryUpdate)) {
      aiResponse.inventoryUpdate.forEach((update: any) => {
        if (update.action === 'add') {
          inventory.push(update.item);
        } else if (update.action === 'remove') {
          const idx = inventory.findIndex((i: any) => i.name === update.item.name);
          if (idx !== -1) inventory.splice(idx, 1);
        }
      });
      updated = true;
    }

    if (updated) {
      await run('UPDATE characters SET hp = ?, inventory = ? WHERE id = ?', [hp, JSON.stringify(inventory), characterId]);
    }

    // 6. Save AI message
    await run('INSERT INTO chat_history (character_id, role, content) VALUES (?, ?, ?)', [characterId, 'assistant', JSON.stringify(aiResponse)]);

    res.json({
      aiMessage: aiResponse,
      updatedState: updated ? { hp, inventory } : null
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to process game message' });
  }
};

export const getChatHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  const { characterId } = req.params;
  try {
    const character = await get('SELECT id FROM characters WHERE id = ? AND user_id = ?', [characterId, req.user!.id]);
    if (!character) {
      res.status(404).json({ error: 'Character not found' });
      return;
    }
    const history = await all('SELECT id, role, content, created_at FROM chat_history WHERE character_id = ? ORDER BY id ASC', [characterId]);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
};
