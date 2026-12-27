// Guest speech uses device/browser facilities: no audio upload or paid TTS call.
export function listenGuest(lang, onText, onError, onEnd) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { onError(lang === 'ta' ? 'இந்த உலாவியில் குரல் வசதி இல்லை. கீழே உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்.' : 'Voice input is unavailable in this browser. Type your question below.'); return null; }
  const recognition = new Recognition(); recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN'; recognition.interimResults = false;
  recognition.onresult = event => { const text = event.results?.[0]?.[0]?.transcript; if (text) onText(text); };
  recognition.onerror = () => onError(lang === 'ta' ? 'குரல் கேட்க முடியவில்லை. கீழே தட்டச்சு செய்யவும்.' : 'Could not hear that. Type your question below.');
  recognition.onend = onEnd; recognition.start(); return recognition;
}
export function speakGuest(text, lang) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel(); const speech = new SpeechSynthesisUtterance(text); speech.lang = lang === 'ta' ? 'ta-IN' : 'en-IN'; window.speechSynthesis.speak(speech);
}