import { useState } from 'react';
import Anthropic from '@anthropic-ai/sdk';

const KEY_NAME = 'forest-insights-anthropic-key';
const MODEL = 'claude-sonnet-5-6';

// The site is public, so it ships without a key. Each user enters their own,
// and it is sent only to api.anthropic.com.
export async function askModel(promptText) {
  const apiKey = localStorage.getItem(KEY_NAME);
  if (!apiKey) throw new Error('לשאלה חופשית יש להזין מפתח API של Anthropic. התבניות המוכנות עובדות גם בלי מפתח.');
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  let message;
  try {
    message = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: promptText }],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new Error('מפתח ה-API אינו תקין.');
    if (err instanceof Anthropic.RateLimitError) throw new Error('חריגה ממכסת הבקשות. נסה שוב בעוד דקה.');
    if (err instanceof Anthropic.APIConnectionError) throw new Error('אין חיבור לשרת של Anthropic.');
    if (err instanceof Anthropic.APIError) throw new Error(`שגיאת שרת (${err.status}): ${err.message}`);
    throw err;
  }
  if (message.stop_reason === 'refusal') throw new Error('המודל סירב לענות על השאלה.');
  const text = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  if (!text) throw new Error('התקבלה תשובה ריקה.');
  return text;
}

export function ModelSettings() {
  const [saved, setSaved] = useState(() => !!localStorage.getItem(KEY_NAME));
  const [draft, setDraft] = useState('');

  const save = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    localStorage.setItem(KEY_NAME, draft.trim());
    setDraft('');
    setSaved(true);
  };
  const remove = () => {
    localStorage.removeItem(KEY_NAME);
    setSaved(false);
  };

  return (
    <div className="mb-4 bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-gray-700">
      {saved ? (
        <div className="flex items-center justify-between gap-3">
          <span>✓ מפתח API שמור בדפדפן זה</span>
          <button onClick={remove} className="text-xs text-red-600 hover:text-red-800 font-semibold">מחק מפתח</button>
        </div>
      ) : (
        <form onSubmit={save}>
          <label htmlFor="api-key" className="block font-semibold mb-1">מפתח API של Anthropic</label>
          <div className="flex gap-2">
            <input id="api-key" type="password" dir="ltr" autoComplete="off" placeholder="sk-ant-..."
              value={draft} onChange={(e) => setDraft(e.target.value)}
              className="flex-1 min-w-0 bg-white border border-gray-300 rounded-md px-3 py-1.5" />
            <button type="submit" disabled={!draft.trim()}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold rounded-md px-4">שמור</button>
          </div>
        </form>
      )}
      <p className="text-xs text-gray-500 mt-2">
        נדרש רק לשאלה חופשית, והשימוש מחויב בחשבון שלך. המפתח נשמר בדפדפן זה בלבד. השאלה וסיכומי הנתונים נשלחים ל-Anthropic. התבניות המוכנות אינן שולחות דבר.
      </p>
    </div>
  );
}
