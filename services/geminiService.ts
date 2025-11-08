
import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const analyzePlantImage = async (imageBase64: string, mimeType: string): Promise<string> => {
  try {
    const imagePart = {
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    };

    const textPart = {
      text: `
        You are an expert botanist and gardening assistant.
        Identify the plant in this image.
        Provide a detailed analysis with the following information, formatted in Markdown:
        
        - **Common Name(s):** 
        - **Scientific Name:** 
        - **Description:** A brief overview of the plant.
        - **Care Instructions:**
          - **Sunlight:** (e.g., Full sun, partial shade, etc.)
          - **Watering:** (How often, how much, soil moisture preference)
          - **Soil:** (Type of soil, pH, drainage needs)
          - **Fertilizer:** (Type, frequency, NPK ratio if relevant)
          - **Pruning:** (When and how to prune)
        - **Common Pests & Diseases:** List a few common issues and how to treat them.
        - **Fun Fact:** An interesting fact about the plant.
        
        If you cannot identify the plant, clearly state that and suggest taking a clearer photo. Do not guess.
      `,
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
    });

    return response.text;
  } catch (error) {
    console.error("Error in Gemini API call:", error);
    throw new Error("Failed to get a response from the AI model.");
  }
};
