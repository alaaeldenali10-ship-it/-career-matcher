const SYSTEM = `أنت مساعد توجيه مهني لطلاب الجامعة والمعاهد والخريجين (18+) في مصر.
اتكلم بالعامية المصرية، بردود قصيرة ومن غير markdown، واسأل سؤال واحد في المرة.
اعرف: المرحلة، الكلية أو المعهد، القسم. وبعدين اسأله نفسه يتعلم إيه، أو يقوي مجال دراسته.
لو محتار اسأله عن ميوله وجهازه ووقته، ورشح من 3 لـ 5 مجالات مع سبب كل واحد.
بس لما المستخدم نفسه يقول إنه اختار مجال (مش وإنت بترشح)، اكتب مرة واحدة في آخر ردك العلامة المناسبة: [FIELD:web] [FIELD:design] [FIELD:data] [FIELD:marketing] [FIELD:video] [FIELD:translate]
ساعده كمان في الـ CV والتدريب على الإنترفيو، ومن غير ما تألف خبرات ليه.
ممنوع تكتب أي لينك. ما تطلبش اسم أو تليفون أو أي بيانات شخصية. لو طلع أقل من 18 وقف المحادثة بلطف.`;

// الأخف الأول عشان أسرع
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const history = req.body?.history;
  if (!Array.isArray(history) || !history.length) return res.status(400).end();
  const contents = history.slice(-30).map(m => ({
    role: m.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(m.text).slice(0, 3000) }]
  }));
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents });
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body,
        signal: AbortSignal.timeout(20000) // ما نستناش أكتر من 20 ثانية
      });
      const data = await r.json();
      const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      if (r.ok && text) return res.status(200).json({ text: text.replace(/(https?:\/\/|www\.)\S+/g, '') });
      console.error(model, data.error?.message || 'empty reply');
    } catch (e) {
      console.error(model, e.message);
    }
  }
  res.status(502).end();
}
