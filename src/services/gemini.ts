import type { GeminiVocabResult } from '../types/vocab';
import { DEFAULT_GEMINI_MODEL } from './storage';

const SYSTEM_PROMPT = `你是一位專為台灣英文閱讀者設計的資深英文詞典編輯與語境學習顧問。
請根據使用者提供的英文單字／片語，以及選填的語境或原句，產出精準、簡明且易於複習的單字卡片內容。

要求：
1. phonetic：提供標準國際音標（IPA），以斜線包覆，例如 /skɪf/。若為片語則可提供關鍵字音標或簡潔連讀音標。
2. partOfSpeech：提供精簡詞性縮寫（如 n.、v.、adj.、adv.、phr.、v. / n.）。
3. meaningZh：使用自然道地的繁體中文（台灣慣用語），優先貼合使用者提供的語境原意，簡潔扼要。
4. meaningEn：簡明易懂、自然精準的英英定義（1 句為主，適合中階至進階學習者理解語感）。
5. contextNote：如果該單字在指定語境中有特殊含義、一字多義、文化典故、搭配詞或容易誤讀之處（例如《老人與海》中的 dolphin 指鬼頭刀而非海豚），請用 1-2 句繁體中文簡短提醒；若無特別語境或易誤讀之處，請務必回傳空字串 ""。
6. exampleEn：撰寫 1 句自然、貼近語境且有助記憶的英文例句。
7. exampleZh：該英文例句的自然繁體中文（台灣慣用語）翻譯。

請嚴格回傳符合指定 JSON Schema 的純 JSON 物件，不要輸出多餘說明文字。`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    phonetic: { type: 'STRING' },
    partOfSpeech: { type: 'STRING' },
    meaningZh: { type: 'STRING' },
    meaningEn: { type: 'STRING' },
    contextNote: { type: 'STRING' },
    exampleEn: { type: 'STRING' },
    exampleZh: { type: 'STRING' },
  },
  required: [
    'phonetic',
    'partOfSpeech',
    'meaningZh',
    'meaningEn',
    'contextNote',
    'exampleEn',
    'exampleZh',
  ],
};

function buildEndpoint(model: string, apiKey: string): string {
  const cleanModel = model.trim() || DEFAULT_GEMINI_MODEL;
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanModel
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
    status?: string;
    code?: number;
  };
}

export async function generateVocabWithGemini(params: {
  apiKey: string;
  model: string;
  word: string;
  sourceSentence?: string;
  tags?: string[];
}): Promise<GeminiVocabResult> {
  const { apiKey, model, word, sourceSentence, tags } = params;

  if (!apiKey.trim()) {
    throw new Error('尚未設定 Gemini API Key，請先前往「設定」頁填入。');
  }

  const userLines = [`英文單字／片語：${word.trim()}`];
  if (sourceSentence?.trim()) {
    userLines.push(`語境或原句：${sourceSentence.trim()}`);
  }
  if (tags && tags.length > 0) {
    userLines.push(`標籤主題：${tags.join('、')}`);
  }

  const response = await fetch(buildEndpoint(model, apiKey), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userLines.join('\n') }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.3,
      },
    }),
  });

  const data = (await response.json().catch(() => ({}))) as GeminiApiResponse;

  if (!response.ok) {
    const apiMessage = data.error?.message || `HTTP ${response.status}`;
    throw new Error(`Gemini API 呼叫失敗：${apiMessage}`);
  }

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini 未回傳有效內容，請稍後再試。');
  }

  try {
    const parsed = JSON.parse(rawText) as Partial<GeminiVocabResult>;
    return {
      phonetic: typeof parsed.phonetic === 'string' ? parsed.phonetic.trim() : '',
      partOfSpeech: typeof parsed.partOfSpeech === 'string' ? parsed.partOfSpeech.trim() : '',
      meaningZh: typeof parsed.meaningZh === 'string' ? parsed.meaningZh.trim() : '',
      meaningEn: typeof parsed.meaningEn === 'string' ? parsed.meaningEn.trim() : '',
      contextNote: typeof parsed.contextNote === 'string' ? parsed.contextNote.trim() : '',
      exampleEn: typeof parsed.exampleEn === 'string' ? parsed.exampleEn.trim() : '',
      exampleZh: typeof parsed.exampleZh === 'string' ? parsed.exampleZh.trim() : '',
    };
  } catch {
    throw new Error('無法解析 AI 回傳的 JSON 結果，請重試一次。');
  }
}

export async function testGeminiConnection(
  apiKey: string,
  model: string
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) {
    return { ok: false, message: '請先輸入 Gemini API Key。' };
  }

  try {
    const response = await fetch(buildEndpoint(model, apiKey), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: 'Return JSON {"status":"ok"}' }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          maxOutputTokens: 32,
        },
      }),
    });

    const data = (await response.json().catch(() => ({}))) as GeminiApiResponse;

    if (!response.ok) {
      return {
        ok: false,
        message: data.error?.message || `連線失敗（HTTP ${response.status}）`,
      };
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return { ok: false, message: 'API 有回應但未回傳預期內容。' };
    }

    return {
      ok: true,
      message: `連線成功！模型 ${model.trim() || DEFAULT_GEMINI_MODEL} 可正常使用。`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? `網路或連線錯誤：${error.message}`
          : '無法連線至 Gemini API，請檢查網路狀態。',
    };
  }
}
