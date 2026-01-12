
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export type MoodType = 'neutral' | 'happy' | 'sad' | 'anxious' | 'tired' | 'excited';

export interface Voxel {
  x: number;
  y: number;
  z: number;
  color: string;
}

interface FeedbackResult {
  text: string;
  mood: MoodType;
}

/**
 * Analyzes the user's emotional state and returns a comforting response
 * along with a mood tag to update the 3D environment.
 */
export const getEmotionalFeedback = async (input: string): Promise<FeedbackResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `User says: "${input}". 
      Respond as a cozy, non-judgmental animal companion. 
      Keep it very short (under 12 words). 
      Categorize the tone into one of: neutral, happy, sad, anxious, tired, excited.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: {
              type: Type.STRING,
              description: 'Comforting, short response from the cat.',
            },
            mood: {
              type: Type.STRING,
              description: 'The classified mood for visual feedback.',
            }
          },
          required: ["text", "mood"],
        },
      },
    });

    const result = JSON.parse(response.text || '{"text": "I hear you.", "mood": "neutral"}');
    return {
      text: result.text,
      mood: result.mood.toLowerCase() as MoodType
    };
  } catch (error) {
    console.error("Gemini Emotional API Error:", error);
    return {
      text: "I'm right here with you.",
      mood: 'neutral'
    };
  }
};

/**
 * Generates a voxel representation of an image.
 */
export const generate3DFromImage = async (base64Data: string, mimeType: string): Promise<Voxel[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        },
        {
          text: "Convert the main subject of this image into a 3D voxel model. Provide a JSON array of voxels where each voxel has x, y, z coordinates (integers 0-10) and a hex color code. Limit to max 400 voxels to stay within performance limits. Focus on making it recognizable."
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              x: { type: Type.INTEGER },
              y: { type: Type.INTEGER },
              z: { type: Type.INTEGER },
              color: { type: Type.STRING, description: "Hex color code starting with #" }
            },
            required: ["x", "y", "z", "color"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("3D Model Generation Error:", error);
    throw error;
  }
};
