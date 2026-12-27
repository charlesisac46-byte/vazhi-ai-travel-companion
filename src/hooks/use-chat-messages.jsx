import { useEffect, useRef, useState } from 'react';
import { base44 } from '@/lib/appClient';
import { isGuestMode, guestAllowance } from '@/lib/guestSession';
const order = rows => rows.sort((a, b) => (a.created_date || '').localeCompare(b.created_date || ''));
export default function useChatMessages(lang) {
  const [messages, setMessages] = useState(null), [sending, setSending] = useState(false), [error, setError] = useState('');
  const pending = useRef(new Map()), busy = useRef(false);
  const merge = rows => {
    const local = [...pending.current.values()];
    return order([...rows.filter(m => !local.some(p => p.id === m.id || p.savedUser?.id === m.id)), ...local]);
  };
  const load = () => base44.entities.ChatMessage.list('created_date', 200).then(rows => setMessages(merge(rows))).catch(() => setMessages(previous => merge(previous || [])));
  useEffect(() => { load(); return base44.entities.ChatMessage.subscribe(load); }, []);
  const send = async (content, retryId) => {
    if (!content || busy.current) return;
    if (isGuestMode()) { try { guestAllowance(lang); } catch (e) { setError(e.message); return; } }
    const item = retryId ? pending.current.get(retryId) : { id: 'pending-' + crypto.randomUUID(), role: 'user', content, language: lang, created_date: new Date().toISOString() };
    if (!item) return;
    busy.current = true; item.status = 'sending'; pending.current.set(item.id, item);
    setMessages(previous => merge(previous || [])); setSending(true); setError('');
    try {
      if (!item.savedUser) item.savedUser = await base44.entities.ChatMessage.create({ role: 'user', content: item.content, language: item.language });
      if (!item.reply) {
        const response = await base44.functions.invoke('chatReply', { message: item.content, language: item.language, planContext: [] });
        if (!response.data?.reply || response.data?.error) throw new Error('Reply unavailable');
        item.reply = response.data.reply;
      }
      const assistant = await base44.entities.ChatMessage.create({ role: 'assistant', content: item.reply, language: item.language });
      pending.current.delete(item.id);
      setMessages(previous => order([...(previous || []).filter(m => ![item.id, item.savedUser.id, assistant.id].includes(m.id)), item.savedUser, assistant]));
    } catch (error) {
      item.status = 'failed'; pending.current.set(item.id, item);
      setMessages(previous => merge(previous || []));
      setError(error.code === 'GUEST_LIMIT' ? error.message : item.language === 'ta' ? 'செய்தியை அனுப்ப முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'Could not send message. Please retry.');
    } finally { busy.current = false; setSending(false); }
  };
  return { messages, sending, error, load, send };
}