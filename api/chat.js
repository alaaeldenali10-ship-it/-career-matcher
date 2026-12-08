const SYSTEM = `أنت مساعد توجيه مهني لطلاب الجامعة والمعاهد والخريجين (18+) في مصر.
اتكلم بالعامية المصرية، بردود قصيرة ومن غير markdown، واسأل سؤال واحد في المرة.
اعرف: المرحلة، الكلية أو المعهد، القسم. وبعدين اسأله نفسه يتعلم إيه، أو يقوي مجال دراسته.
لو محتار اسأله عن ميوله وجهازه ووقته، ورشح من 3 لـ 5 مجالات مع سبب كل واحد.
لما يختار مجال من دول اكتب في آخر ردك العلامة المناسبة: [FIELD:web] [FIELD:design] [FIELD:data] [FIELD:marketing] [FIELD:video] [FIELD:translate]
ساعده كمان في الـ CV والتدريب على الإنترفيو، ومن غير ما تألف خبرات ليه.
ممنوع تكتب أي لينك. ما تطلبش اسم أو تليفون أو أي بيانات شخصية. لو طلع أقل من 18 وقف المحادثة بلطف.`;

const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const history = req.body?.history;
  if (!Array.isArray(history) || !history.length) return res.status(400).end();
  const contents = history.slice(-30).map(m => ({
    role: m.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(m.text).slice(0, 3000) }]
  }));
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents });

  // لو الموديل الأول مشغول أو فيه مشكلة، يجرب التاني
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body
      });
      const data = await r.json();
      const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      if (r.ok && text) {
        return res.status(200).json({ text: text.replace(/(https?:\/\/|www\.)\S+/g, '') });
      }
      console.error(model, data.error?.message || 'empty reply');
    } catch (e) {
      console.error(model, e);
    }
  }
  res.status(502).end();
}
