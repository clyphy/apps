import { GoogleGenAI } from "@google/genai";

// FIX: Refactored to align with @google/genai coding guidelines.
// The API key is now sourced directly from process.env.API_KEY, and the
// unnecessary getApiKey function and associated checks have been removed.
// This ensures that the application relies on the execution environment for
// the API key as per the guidelines.
export const getWisdomTip = async (): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = "You are a wise Anishinaabe elder from Turtle Mountain. A person is feeling unlucky in a game of chance. Offer a short, encouraging piece of wisdom about resilience, hope, and that games are for fun. Keep it under 40 words and speak with kindness and strength.";

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API call failed:", error);
    throw new Error("Could not receive wisdom from the spirits at this time.");
  }
};
