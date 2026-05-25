import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useAuthStore } from '../store/authStore';
import { LogOut, Plus, Trash2, Play } from 'lucide-react';

interface Character {
  id: number;
  name: string;
  class: string;
  race: string;
  level: number;
}

const Dashboard = () => {
  const [characters, setCharacters] = useState<Character[]>([]);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const [showCreate, setShowCreate] = useState(false);
  const [newChar, setNewChar] = useState({
    name: '', class: 'Fighter', race: 'Human',
    strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10
  });

  useEffect(() => {
    fetchCharacters();
  }, []);

  const fetchCharacters = async () => {
    try {
      const { data } = await client.get('/characters');
      setCharacters(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await client.post('/characters', newChar);
      setShowCreate(false);
      setNewChar({
        name: '', class: 'Fighter', race: 'Human',
        strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10
      });
      fetchCharacters();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this character?')) {
      try {
        await client.delete(`/characters/${id}`);
        fetchCharacters();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-8">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Welcome, {user?.username}</h1>
        <button onClick={handleLogout} className="flex items-center gap-2 bg-slate-200 px-4 py-2 rounded hover:bg-slate-300">
          <LogOut size={18} /> Logout
        </button>
      </header>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-semibold">Your Characters</h2>
        <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          <Plus size={18} /> Create Character
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white p-4 rounded shadow mb-6 flex flex-col gap-4">
          <div className="flex gap-4 items-end">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold">Name</label>
              <input type="text" required value={newChar.name} onChange={e => setNewChar({...newChar, name: e.target.value})} className="border p-2 rounded w-48" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold">Class</label>
              <select value={newChar.class} onChange={e => setNewChar({...newChar, class: e.target.value})} className="border p-2 rounded w-32">
                <option>Fighter</option><option>Wizard</option><option>Rogue</option><option>Cleric</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold">Race</label>
              <select value={newChar.race} onChange={e => setNewChar({...newChar, race: e.target.value})} className="border p-2 rounded w-32">
                <option>Human</option><option>Elf</option><option>Dwarf</option><option>Halfling</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].map(stat => (
              <div key={stat} className="flex flex-col gap-1">
                <label className="text-xs font-semibold uppercase">{stat.substring(0, 3)}</label>
                <input type="number" min="1" max="20" required value={(newChar as any)[stat]} onChange={e => setNewChar({...newChar, [stat]: parseInt(e.target.value)})} className="border p-1 rounded w-full text-sm" />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Save Character</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {characters.map(char => (
          <div key={char.id} className="bg-white p-6 rounded shadow border border-slate-100 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold mb-2">{char.name}</h3>
              <p className="text-slate-600">Level {char.level} {char.race} {char.class}</p>
            </div>
            <div className="flex justify-between mt-6">
              <button onClick={() => navigate(`/game/${char.id}`)} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold">
                <Play size={18} /> Play
              </button>
              <button onClick={() => handleDelete(char.id)} className="text-red-500 hover:text-red-700">
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
        {characters.length === 0 && (
          <p className="text-slate-500 col-span-full">No characters found. Create one to start playing!</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
