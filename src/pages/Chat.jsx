import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import { useVoice } from '@/components/VoiceAssistant';
import { useOnlineStatus } from '@/hooks/use-online';
import { toast } from '@/components/ui/use-toast';
import EmptyState from '@/components/EmptyState';
import PullToRefresh from '@/components/PullToRefresh';
import AppHeader from '@/components/AppHeader';
import useChatMessages from '@/hooks/use-chat-messages';
import { MessageCircle, Send, Mic, Loader2, Volume2 } from 'lucide-react';

const SUGGESTIONS = [
  { en: 'How much for an auto from T Nagar to Marina Beach?', ta: 'டி.நகர் முதல் மெரினா வரை ஆட்டோ எவ்வளவு?' },
  { en: 'Suggest a quiet place to visit this evening.', ta: 'இன்று மாலை அமைதியான இடம் ஒன்றை பரிந்துரைக்கவும்.' },
  { en: 'What is the metro fare from Airport to Central?', ta: 'விமான நிலையம் முதல் சென்ட்ரல் வரை மெட்ரோ கட்டணம்?' }
];

export default function Chat() {
  const { lang } = useLanguage();
  const { openVoice } = useVoice();
  const isOnline = useOnlineStatus();
  const { messages, sending, error, load, send: sendMessage } = useChatMessages(lang);
  const visibleMessages = messages?.filter(m => m.language === lang || (!m.language && lang === 'en'));
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);


  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const send = async (text, retryId) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    if (!isOnline) {
      toast({
        variant: 'destructive',
        title: lang === 'ta' ? 'இணையம் இல்லை' : 'You are offline',
        description: lang === 'ta' ? 'இதற்கு இணைய இணைப்பு தேவை.' : 'This needs an internet connection.'
      });
      return;
    }
    setInput('');
    return sendMessage(content, retryId);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pt-6 pb-2 -mb-32 flex flex-col min-w-0" style={{ height: 'calc(100dvh - 5.5rem - env(safe-area-inset-bottom))' }}>
      <div style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <AppHeader
          title={lang === 'ta' ? 'உரையாடல்' : 'Chat'}
        />
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto mt-4 pb-4">
        <PullToRefresh onRefresh={load} scrollContainerRef={scrollRef}>
        <div className="space-y-3">
        {messages === null ? (
          <div className="flex items-center justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : visibleMessages.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border">
            <EmptyState
              icon={MessageCircle}
              title={lang === 'ta' ? 'உரையாடல் வரலாறு இல்லை' : 'No messages yet'}
              message={lang === 'ta' ? 'கீழே உள்ள பரிந்துரைகளில் ஒன்றை தட்டவும் அல்லது உங்கள் கேள்வியை தட்டச்சு செய்யவும்.' : 'Tap a suggestion below or type your question about Chennai.'}
            />
          </div>
        ) : (
          visibleMessages.map((m, i) => (
            <div key={m.id || i} className={'flex ' + (m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={'max-w-[85%] px-4 py-2.5 rounded-2xl ' + (m.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-card border border-border rounded-bl-md')}>
                {m.voice && <Volume2 className="w-4 h-4 mb-1 opacity-70" />}
                <p className="whitespace-pre-wrap leading-relaxed break-words">{m.content}</p>
                {m.status === 'failed' && <button type="button" onClick={() => send(m.content, m.id)} disabled={sending} className="min-h-[44px] text-sm underline underline-offset-4 disabled:opacity-50">{lang === 'ta' ? 'மீண்டும் முயற்சி' : 'Retry'}</button>}
              </div>
            </div>
          ))
        )}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-card border border-border px-4 py-3 rounded-2xl rounded-bl-md">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
        </div>
        </PullToRefresh>
      </div>

      {error && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm mb-3">{error}</div>}

      {/* Suggestions */}
      {messages && visibleMessages.length === 0 && (
        <div className="flex flex-col gap-2 mb-3">
          {SUGGESTIONS.map((s, i) => (
            <button key={i} onClick={() => send(lang === 'ta' ? s.ta : s.en)} className="text-left px-4 py-3 rounded-xl bg-secondary hover:bg-secondary/70 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none">
              {lang === 'ta' ? s.ta : s.en}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2 items-center sticky bottom-0 pt-2">
        <div className="relative min-w-0 flex-1">
          <button type="button" onClick={openVoice} aria-label={lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice assistant'} className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-10 h-10 rounded-full bg-accent text-white shrink-0 active:scale-95 transition-transform">
            <Mic className="w-5 h-5" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'ta' ? 'கேள்வி தட்டச்சு செய்யவும்...' : 'Type your question...'}
            className="w-full min-w-0 h-14 pl-14 pr-5 rounded-full bg-card border border-border text-base"
          />
        </div>
        <button type="submit" aria-label={lang === 'ta' ? 'அனுப்பு' : 'Send'} disabled={sending || !input.trim()} className="flex items-center justify-center w-14 h-14 rounded-full bg-accent text-white disabled:opacity-50 shrink-0">
          {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </form>
    </div>
  );
}