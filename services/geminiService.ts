
import { GoogleGenAI, Type } from "@google/genai";
import { GameState, PileType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface HintResponse {
  from: {
    pileType: PileType;
    pileIndex?: number;
    cardIndex: number;
  };
  to: {
    pileType: PileType;
    pileIndex?: number;
  };
  explanation: string;
}

const HINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    from: {
      type: Type.OBJECT,
      properties: {
        pileType: { type: Type.STRING, enum: ["TABLEAU", "WASTE", "STOCK", "FOUNDATION"] },
        pileIndex: { type: Type.NUMBER },
        cardIndex: { type: Type.NUMBER },
      },
      required: ["pileType", "cardIndex"],
    },
    to: {
      type: Type.OBJECT,
      properties: {
        pileType: { type: Type.STRING, enum: ["TABLEAU", "WASTE", "STOCK", "FOUNDATION"] },
        pileIndex: { type: Type.NUMBER },
      },
      required: ["pileType"],
    },
    explanation: { type: Type.STRING },
  },
  required: ["from", "to", "explanation"],
};

export const getGeminiHint = async (gameState: GameState): Promise<HintResponse | null> => {
  try {
    const prompt = `
      You are a Solitaire Grandmaster. Analyze this ${gameState.mode} Solitaire game state and find the best possible legal move.
      Return the move in JSON format.
      
      Current State:
      - Mode: ${gameState.mode}
      - Tableau: ${JSON.stringify(gameState.tableau.map(p => p.map(c => ({ r: c.rank, s: c.suit, u: c.isFaceUp }))))}
      - Foundation: ${JSON.stringify(gameState.foundation.map(p => p.map(c => ({ r: c.rank, s: c.suit }))))}
      - Waste: ${JSON.stringify(gameState.waste.map(c => ({ r: c.rank, s: c.suit })))}
      - Stock count: ${gameState.stock.length}
      
      Rules:
      1. In Klondike, prioritize moving cards to Foundations.
      2. In Spider, build sequences of the same suit.
      3. Explain why this move is strategic.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: HINT_SCHEMA,
      },
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as HintResponse;
  } catch (error) {
    console.error("Gemini Hint Error:", error);
    return null;
  }
};
