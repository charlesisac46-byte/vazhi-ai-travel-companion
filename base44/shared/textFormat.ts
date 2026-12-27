// Shared helper to make AI text safe for plain chat display and text-to-speech.
// Strips markdown/formatting symbols so nothing gets read aloud as "asterisk", "slash" or "dash".
export function stripFormatting(text) {
  if (!text) return '';
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^\s*#{1,6}\s*/gm, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/(\d)\s*-\s*(\d)/g, '$1 to $2')
    .replace(/\s+-\s+/g, ', ')
    .replace(/\//g, ' ')
    .replace(/[*_#`~>]/g, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\.\s*\./g, '.')
    .trim();
}