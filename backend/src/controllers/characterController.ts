import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { run, get, all } from '../models/db';

export const getCharacters = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const characters = await all('SELECT id, name, class, race, level, hp, max_hp FROM characters WHERE user_id = ?', [req.user!.id]);
    res.json(characters);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch characters' });
  }
};

export const getCharacter = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const character = await get('SELECT * FROM characters WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    if (!character) {
      res.status(404).json({ error: 'Character not found' });
      return;
    }
    // Parse inventory JSON string
    character.inventory = JSON.parse(character.inventory);
    res.json(character);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch character' });
  }
};

export const createCharacter = async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, class: charClass, race, strength, dexterity, constitution, intelligence, wisdom, charisma } = req.body;

  if (!name || !charClass || !race) {
    res.status(400).json({ error: 'Name, class, and race are required' });
    return;
  }

  const hp = 10 + Math.floor(((constitution || 10) - 10) / 2);

  try {
    const result = await run(`
      INSERT INTO characters
      (user_id, name, class, race, strength, dexterity, constitution, intelligence, wisdom, charisma, hp, max_hp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      req.user!.id, name, charClass, race,
      strength || 10, dexterity || 10, constitution || 10,
      intelligence || 10, wisdom || 10, charisma || 10,
      hp, hp
    ]);
    res.status(201).json({ id: result.id, message: 'Character created successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create character' });
  }
};

export const updateCharacter = async (req: AuthRequest, res: Response): Promise<void> => {
  const { hp, max_hp, level, inventory } = req.body;
  const updates: string[] = [];
  const params: any[] = [];

  if (hp !== undefined) { updates.push('hp = ?'); params.push(hp); }
  if (max_hp !== undefined) { updates.push('max_hp = ?'); params.push(max_hp); }
  if (level !== undefined) { updates.push('level = ?'); params.push(level); }
  if (inventory !== undefined) {
    updates.push('inventory = ?');
    params.push(typeof inventory === 'string' ? inventory : JSON.stringify(inventory));
  }

  if (updates.length === 0) {
    res.status(400).json({ error: 'No fields to update' });
    return;
  }

  params.push(req.params.id);
  params.push(req.user!.id);

  try {
    const result = await run(`UPDATE characters SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`, params);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Character not found or not owned by user' });
      return;
    }
    res.json({ message: 'Character updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update character' });
  }
};

export const deleteCharacter = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await run('DELETE FROM characters WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Character not found or not owned by user' });
      return;
    }
    res.json({ message: 'Character deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete character' });
  }
};
