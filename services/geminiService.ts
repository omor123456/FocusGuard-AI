import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult, FocusState } from '../types';

// Initialize the client with the API key from the Vite environment variables
// Note: In local Vite development, we use import.meta.env.VITE_API_KEY
const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY });

// Define the response schema for structured output
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    isFocused: {
      type: Type.BOOLEAN,
      description: "True if the user is studying (looking at screen/book) or if the user is absent/not visible. False ONLY if distracted (phone, looking away).",
    },
    state: {
      type: Type.STRING,
      enum: ["FOCUSED", "DISTRACTED", "ABSENT"],
      description: "The specific state. FOCUSED = working/reading. DISTRACTED = phone/gazing away. ABSENT = no face.",
    },
    phoneDetected: {
      type: Type.BOOLEAN,
      description: "True if a mobile phone is clearly visible in the frame.",
    },
    message: {
      type: Type.STRING,
      description: "Specific feedback: 'Eyes on work', 'Put phone away', 'Good focus', 'Reading mode'.",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Confidence level of the assessment (0-1).",
    },
  },
  required: ["isFocused", "state", "phoneDetected", "message", "confidence"],
};

/**
 * Analyzes a webcam frame to determine focus level with advanced eye-gaze tracking.
 * @param base64Image Base64 encoded image string
 * @returns Parsed AnalysisResult
 */
export const analyzeFrame = async (base64Image: string): Promise<AnalysisResult> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', 
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image,
            },
          },
          {
            text: `Act as a strict study proctor. Analyze this webcam frame.

            RULES FOR "DISTRACTED" (Timer should PAUSE):
            1. PHONE: Any visible mobile phone in hand or being used.
            2. EYE GAZE (Distance): User is looking FAR AWAY (out window, at ceiling, into distance) for more than a glance.
            3. SOCIAL: User is talking to another person.

            RULES FOR "FOCUSED" (Timer should RUN):
            1. SCREEN: Eyes looking at the monitor/camera.
            2. BOOKS/NOTES: Eyes looking DOWN at desk/papers (This is studying, do not mark distracted).
            3. THINKING: Eyes closed briefly or looking up briefly (micro-break) is okay.
            
            RULES FOR "ABSENT" (Timer should RUN):
            1. If no face is detected, assume they are reading a book on the desk or stepped slightly aside but are still working. Mark as ABSENT but treat isFocused as TRUE.

            Output JSON matching the schema.`
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.0, // Zero temperature for maximum deterministic accuracy
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini");
    }

    const data = JSON.parse(text) as AnalysisResult;
    
    return {
      ...data,
      state: data.state as FocusState
    };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Default to focused state on error to prevent annoying interruptions due to network blips
    return {
      isFocused: true,
      state: FocusState.FOCUSED,
      phoneDetected: false,
      message: "Syncing...",
      confidence: 0
    };
  }
};