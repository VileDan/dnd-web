import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../api/client';
import ReactMarkdown from 'react-markdown';
import { Send, ArrowLeft, Shield, Swords, User as UserIcon } from 'lucide-react';

interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
}

interface CharacterDetails {
  id: number;
  name: string;
  class: string;
  race: string;
  level: number;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  hp: number;
  max_hp: number;
  inventory: any[];
}

const DiceModal = ({ trigger, onRoll }: { trigger: any, onRoll: (res: number) => void }) => {
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<number | null>(null);

  const handleRoll = () => {
    setRolling(true);
    setTimeout(() => {
      // Simulate dice roll (simplified to d20 for now)
      const max = parseInt(trigger.dice.replace('d', '')) || 20;
      const res = Math.floor(Math.random() * max) + 1;
      setResult(res);
      setTimeout(() => {
        onRoll(res);
      }, 1500);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white p-8 rounded-lg shadow-xl text-center max-w-sm w-full">
        <h3 className="text-xl font-bold mb-2">Action Required</h3>
        <p className="text-slate-600 mb-6">{trigger.reason}</p>
        <div className="flex justify-center mb-6">
          <div className={`w-24 h-24 bg-blue-100 rounded-xl border-4 border-blue-500 flex items-center justify-center text-4xl font-bold text-blue-700 ${rolling && !result ? 'animate-spin' : ''}`}>
            {result ? result : trigger.dice}
          </div>
        </div>
        {!result && (
          <button onClick={handleRoll} disabled={rolling} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 w-full">
            {rolling ? 'Rolling...' : `Roll ${trigger.dice} + ${trigger.modifierStat}`}
          </button>
        )}
      </div>
    </div>
  );
};

const Game = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [character, setCharacter] = useState<CharacterDetails | null>(null);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [diceTrigger, setDiceTrigger] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const fetchData = async () => {
    try {
      const charRes = await client.get(`/characters/${id}`);
      setCharacter(charRes.data);
      const histRes = await client.get(`/game/chat/${id}`);

      const formattedHistory = histRes.data.map((msg: any) => {
        let content = msg.content;
        if (msg.role === 'assistant') {
          try {
            const parsed = JSON.parse(msg.content);
            content = parsed.message;
          } catch(e) {}
        }
        return { ...msg, content };
      });
      setHistory(formattedHistory);
    } catch (err) {
      console.error(err);
      navigate('/');
    }
  };

  const sendMessage = async (messageText: string, rollResult?: number) => {
    if (!messageText.trim()) return;

    let displayMsg = messageText;
    if (rollResult) displayMsg += ` (Rolled: ${rollResult})`;

    setHistory(prev => [...prev, { role: 'user', content: displayMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await client.post('/game/chat', { characterId: id, message: messageText, rollResult });
      const { aiMessage, updatedState } = res.data;

      setHistory(prev => [...prev, { role: 'assistant', content: aiMessage.message }]);

      if (updatedState && character) {
        setCharacter({ ...character, hp: updatedState.hp, inventory: updatedState.inventory });
      }

      if (aiMessage.diceRollTrigger) {
        setDiceTrigger(aiMessage.diceRollTrigger);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRollComplete = (result: number) => {

    setDiceTrigger(null);
    sendMessage(`I proceed with the action.`, result);
  };

  if (!character) return <div className="p-8">Loading...</div>;

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden text-slate-800">
      {/* Left Panel: Chat */}
      <div className="flex-1 flex flex-col w-2/3 border-r border-slate-200 bg-white">
        <div className="p-4 border-b border-slate-200 flex items-center gap-4 bg-slate-50">
          <button onClick={() => navigate('/')} className="p-2 hover:bg-slate-200 rounded-full transition">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-xl font-bold">Campaign: {character.name}'s Journey</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {history.length === 0 && (
            <div className="text-center text-slate-500 mt-10">
              <p>Your journey begins now...</p>
              <button onClick={() => sendMessage("I am ready to start my adventure.")} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Begin</button>
            </div>
          )}
          {history.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-xl p-4 ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-800 border border-slate-200'}`}>
                {msg.role === 'assistant' ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 text-slate-500 border border-slate-200 rounded-xl p-4 animate-pulse">
                The DM is thinking...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <form onSubmit={(e) => { e.preventDefault(); sendMessage(input); }} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="What do you do?"
              disabled={loading || !!diceTrigger}
              className="flex-1 border border-slate-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
            />
            <button type="submit" disabled={loading || !input.trim() || !!diceTrigger} className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition flex items-center justify-center w-12">
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>

      {/* Right Panel: Character Stats */}
      <div className="w-1/3 bg-slate-50 p-6 flex flex-col overflow-y-auto">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
              <UserIcon size={32} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">{character.name}</h2>
              <p className="text-slate-500 font-medium">Level {character.level} {character.race} {character.class}</p>
            </div>
          </div>

          <div className="mb-4">
            <div className="flex justify-between mb-1">
              <span className="font-semibold text-sm">HP</span>
              <span className="font-bold text-sm">{character.hp} / {character.max_hp}</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-3">
              <div className="bg-red-500 h-3 rounded-full transition-all duration-500" style={{ width: `${(character.hp / character.max_hp) * 100}%` }}></div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-6">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Swords size={20}/> Attributes</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-2 border border-slate-100 rounded bg-slate-50">
              <div className="text-xs text-slate-500 font-bold uppercase">STR</div>
              <div className="text-lg font-bold">{character.strength}</div>
            </div>
            <div className="p-2 border border-slate-100 rounded bg-slate-50">
              <div className="text-xs text-slate-500 font-bold uppercase">DEX</div>
              <div className="text-lg font-bold">{character.dexterity}</div>
            </div>
            <div className="p-2 border border-slate-100 rounded bg-slate-50">
              <div className="text-xs text-slate-500 font-bold uppercase">CON</div>
              <div className="text-lg font-bold">{character.constitution}</div>
            </div>
            <div className="p-2 border border-slate-100 rounded bg-slate-50">
              <div className="text-xs text-slate-500 font-bold uppercase">INT</div>
              <div className="text-lg font-bold">{character.intelligence}</div>
            </div>
            <div className="p-2 border border-slate-100 rounded bg-slate-50">
              <div className="text-xs text-slate-500 font-bold uppercase">WIS</div>
              <div className="text-lg font-bold">{character.wisdom}</div>
            </div>
            <div className="p-2 border border-slate-100 rounded bg-slate-50">
              <div className="text-xs text-slate-500 font-bold uppercase">CHA</div>
              <div className="text-lg font-bold">{character.charisma}</div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex-1">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Shield size={20}/> Inventory</h3>
          {character.inventory.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-4">Your bag is empty.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {character.inventory.map((item, idx) => (
                <div key={idx} className="aspect-square bg-slate-100 border border-slate-200 rounded flex flex-col items-center justify-center p-1 group relative cursor-help">
                  <div className="w-8 h-8 bg-slate-300 rounded-full mb-1 opacity-50"></div>
                  <span className="text-[10px] text-center leading-tight truncate w-full px-1">{item.name}</span>
                  <div className="absolute hidden group-hover:block bottom-full mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded z-10">
                    <strong>{item.name}</strong><br/>{item.description}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {diceTrigger && <DiceModal trigger={diceTrigger} onRoll={handleRollComplete} />}
    </div>
  );
};

export default Game;
