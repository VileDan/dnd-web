import { GoogleGenerativeAI, Schema, SchemaType } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || 'dummy_key';
const genAI = new GoogleGenerativeAI(apiKey);
// Using standard gemini-1.5-flash as default, structured output available on gemini-1.5-pro and flash
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

const responseSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    message: {
      type: SchemaType.STRING,
      description: "The response message from the Dungeon Master (DM) to the player, describing the scene, results of actions, or dialogue. Use markdown for formatting (*italics* for actions/descriptions, **bold** for emphasis)."
    },
    diceRollTrigger: {
      type: SchemaType.OBJECT,
      description: "Include this ONLY if a dice roll is required to determine the outcome of the user's action.",
      properties: {
        reason: { type: SchemaType.STRING, description: "Why the roll is needed (e.g. 'Strength check to break the door')" },
        dice: { type: SchemaType.STRING, description: "The dice to roll, e.g., 'd20'" },
        modifierStat: { type: SchemaType.STRING, description: "The stat modifier to apply, e.g., 'strength', 'dexterity'" }
      },
      required: ["reason", "dice", "modifierStat"]
    },
    inventoryUpdate: {
      type: SchemaType.ARRAY,
      description: "Include this ONLY if the character gains or loses items.",
      items: {
        type: SchemaType.OBJECT,
        properties: {
          action: { type: SchemaType.STRING, description: "'add' or 'remove'" },
          item: {
            type: SchemaType.OBJECT,
            properties: {
              name: { type: SchemaType.STRING },
              description: { type: SchemaType.STRING },
              icon: { type: SchemaType.STRING, description: "A generic icon name like 'sword', 'potion', 'shield', 'key', 'default'" }
            },
            required: ["name", "description", "icon"]
          }
        },
        required: ["action", "item"]
      }
    },
    hpUpdate: {
      type: SchemaType.INTEGER,
      description: "Include this ONLY if the character takes damage (negative number) or heals (positive number). Exclude if no change."
    }
  },
  required: ["message"]
};

export const generateDMResponse = async (chatHistory: {role: string, content: string}[], characterInfo: any, userInput: string) => {
  const systemPrompt = `You are the Dungeon Master for a solo tabletop RPG.
The player character is:
Name: ${characterInfo.name}
Class: ${characterInfo.class}
Race: ${characterInfo.race}
Level: ${characterInfo.level}
Stats: STR ${characterInfo.strength}, DEX ${characterInfo.dexterity}, CON ${characterInfo.constitution}, INT ${characterInfo.intelligence}, WIS ${characterInfo.wisdom}, CHA ${characterInfo.charisma}
HP: ${characterInfo.hp}/${characterInfo.max_hp}
Inventory: ${JSON.stringify(characterInfo.inventory)}

You must respond in JSON format adhering strictly to the provided schema. Manage the game world, present challenges, and react to the player's actions.`;

  const formattedHistory = chatHistory.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  const chat = model.startChat({
    history: [
      { role: "user", parts: [{ text: systemPrompt }] },
      { role: "model", parts: [{ text: "Understood. I am the DM and will output JSON matching the schema." }] },
      ...formattedHistory
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
    }
  });

  try {
    const result = await chat.sendMessage(userInput);
    const responseText = result.response.text();
    return JSON.parse(responseText);
  } catch (error) {
    console.error("AI Generation Error:", error);
    throw new Error("Failed to generate AI response");
  }
};
