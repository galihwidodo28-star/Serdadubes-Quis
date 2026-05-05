import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface Question {
  id: number;
  question: string;
  options: string[];
  answer: string;
}

export async function generateQuizQuestions(
  kelas: string,
  mataPelajaran: string,
  materi: string,
  bobot: string,
  jumlah: number
): Promise<Question[]> {
  const prompt = `Buatkan ${jumlah} soal pilihan ganda untuk kuis sekolah dasar.
  Detail:
  - Kelas: ${kelas}
  - Mata Pelajaran: ${mataPelajaran}
  - Materi: ${materi}
  - Bobot: ${bobot}
  Setiap soal harus memiliki 4 pilihan jawaban (A, B, C, D) dan satu jawaban yang benar.
  Berikan output dalam format JSON array.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.NUMBER },
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of 4 options (e.g. ['A. Answer', 'B. Answer', ...])"
              },
              answer: { type: Type.STRING, description: "The correct option (e.g. 'A' or the full text of the correct option)" }
            },
            required: ["id", "question", "options", "answer"]
          }
        }
      }
    });

    const result = JSON.parse(response.text || "[]");
    return result;
  } catch (error) {
    console.error("Error generating questions:", error);
    // Fallback Mock Data if API fails or for offline dev
    return Array.from({ length: jumlah }).map((_, i) => ({
      id: i + 1,
      question: `Contoh Pertanyaan ${i + 1} untuk ${materi}?`,
      options: ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      answer: "A"
    }));
  }
}
