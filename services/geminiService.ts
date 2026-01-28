
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateMarketingMap = async (imageB64: string, name: string, desc: string) => {
  const prompt = `Analyze this product image and its description: "${name}: ${desc}".
  Generate a comprehensive marketing mind map structure.
  Return the data as a JSON object with:
  1. "categories": An array of objects, each with "id", "title" (e.g. Ad Copy, Social Posts, Email), and "contents" (an array of specific marketing assets).
  2. Each asset in "contents" should have a "title" (e.g., "Facebook Ad Headline") and "body" (the actual high-converting copy).
  
  Be creative and strategic. Include Ad Copy, Video Scripts, Social Posts, Email Marketing, Creative Angles, and Market Insights.
  The copy must be professional and ready to use.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: imageB64.split(',')[1] || imageB64 } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          categories: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                contents: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      body: { type: Type.STRING }
                    },
                    required: ["title", "body"]
                  }
                }
              },
              required: ["id", "title", "contents"]
            }
          }
        },
        required: ["categories"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{}');
  } catch (e) {
    console.error("Failed to parse AI response", e);
    throw e;
  }
};

export const refineContentWithGrounding = async (currentContent: string, instruction: string) => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Refine this marketing content: "${currentContent}" based on this instruction: "${instruction}".
    Use real-world trends or competitive research if applicable.
    Return the refined content text clearly.`,
    config: {
        tools: [{googleSearch: {}}]
    }
  });

  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'Source',
    uri: chunk.web?.uri || ''
  })).filter((s: any) => s.uri) || [];

  return {
    text: response.text,
    sources
  };
};
