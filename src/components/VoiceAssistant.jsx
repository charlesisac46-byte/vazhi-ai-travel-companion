import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/lib/appClient';
import { isGuestMode, guestAllowance } from '@/lib/guestSession';
import { listenGuest, speakGuest } from '@/lib/guestSpeech';
import { useLanguage } from '@/lib/LanguageContext';
import { Mic, X, Loader2, Send, Volume2, Square } from 'lucide-react';

const VoiceContext = createContext();

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error('useVoice must be used within VoiceAssistant');
  return ctx;
}

export default function VoiceAssistant({ children }) {
  const { lang } = useLanguage();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | recording | transcribing | thinking | speaking | done | error
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { setTranscript(''); setReply(''); setError(''); }, [lang]);
  const isMobileViewport = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
  const recorderRef = useRef(null);
  const recognitionRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioRef = useRef(null);

  const openVoice = useCallback(() => {
    setOpen(true);
    setError('');
    setTranscript('');
    setReply('');
    setAudioUrl('');
    setStatus('idle');
    try { window.history.pushState({ voiceModal: true }, ''); } catch {}
  }, []);

  const close = useCallback(() => {
    stopRecording();
    if (window.history.state && window.history.state.voiceModal) {
      window.history.back();
    } else {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      stopRecording();
      setOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const stopRecording = () => {
    if (recognitionRef.current) { recognitionRef.current.stop(); recognitionRef.current = null; }
    if (isGuestMode()) window.speechSynthesis?.cancel();
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch {}
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setError('');
    setTranscript('');
    setReply('');
    setAudioUrl('');
    setStatus('recording');
    if (isGuestMode()) {
      try {
        guestAllowance(lang);
        recognitionRef.current = listenGuest(lang, text => { setTranscript(text); processReply(text); }, message => { setError(message); setStatus('idle'); setRecording(false); }, () => { setRecording(false); setStatus(value => value === 'recording' ? 'idle' : value); });
        setRecording(!!recognitionRef.current);
      } catch (e) { setError(e.code === 'GUEST_LIMIT' ? e.message : lang === 'ta' ? 'கீழே உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்.' : 'Type your question below.'); setStatus('idle'); }
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        setRecording(false);
        setStatus('transcribing');
        try {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const file = new File([blob], 'voice.webm', { type: 'audio/webm' });
          const up = await base44.integrations.Core.UploadPrivateFile({ file });
          const signed = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: up.file_uri });
          const res = await base44.functions.invoke('transcribeVoice', { audio_url: signed.signed_url, language: lang });
          const text = (res.data && res.data.text) || '';
          if (!text) {
            setStatus('error');
            setError(lang === 'ta' ? 'குரல் கேட்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'Could not hear that. Please try again.');
            return;
          }
          setTranscript(text);
          await processReply(text);
        } catch (e) {
          setStatus('error');
          setError(lang === 'ta' ? 'ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.' : 'Something went wrong. Please try again.');
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (e) {
      setStatus('error');
      setError(lang === 'ta' ? 'மைக் அணுகல் மறுக்கப்பட்டது. உலாவி அமைப்புகளை சரிபார்க்கவும்.' : 'Microphone access blocked. Check browser settings.');
    }
  };

  const processReply = async (message) => {
    setStatus('thinking');
    try {
      if (isGuestMode()) guestAllowance(lang);
      await base44.entities.ChatMessage.create({ role: 'user', content: message, language: lang, voice: true });
      const res = await base44.functions.invoke('chatReply', { message, language: lang, planContext: [] });
      const replyText = (res.data && res.data.reply) || '';
      if (!replyText || res.data?.error) throw new Error('Reply unavailable');
      setReply(replyText);
      await base44.entities.ChatMessage.create({ role: 'assistant', content: replyText, language: lang });
      setStatus('speaking');
      if (isGuestMode()) { speakGuest(replyText, lang); setStatus('done'); return; }
      try {
        const sp = await base44.functions.invoke('speakReply', { text: replyText, language: lang });
        const url = (sp.data && sp.data.url) || '';
        setAudioUrl(url);
        if (url && audioRef.current) {
          audioRef.current.src = url;
          audioRef.current.play().catch(() => {});
        }
      } catch {}
      setStatus('done');
    } catch (e) {
      setStatus('error');
      setError(e.code === 'GUEST_LIMIT' ? e.message : lang === 'ta' ? 'ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.' : 'Something went wrong. Please try again.');
    }
  };

  const sendText = async (text) => {
    if (!text.trim()) return;
    setTranscript(text);
    await processReply(text);
  };

  const value = { openVoice, open, close };

  return (
    <VoiceContext.Provider value={value}>
      {children}
      {/* Floating mic button */}
      {location.pathname !== '/chat' && <button
        type="button"
        onClick={openVoice}
        aria-label={lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice assistant'}
        className="fixed z-50 left-3 flex items-center justify-center w-12 h-12 rounded-full bg-accent text-white shadow-xl shadow-accent/40 active:scale-95 transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom))' }}
      >
        <span className="pulse-ring absolute inset-0 rounded-full pointer-events-none" />
        <Mic className="w-6 h-6 relative" strokeWidth={2.4} />
      </button>}

      {/* Overlay */}
      <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-0 md:p-4"
          onClick={close}
        >
          <motion.div
            initial={isMobileViewport ? { y: '100%' } : { y: 0 }}
            animate={{ y: 0 }}
            exit={isMobileViewport ? { y: '100%' } : { y: 0 }}
            transition={isMobileViewport ? { type: 'spring', stiffness: 420, damping: 34 } : { duration: 0 }}
            drag={isMobileViewport ? 'y' : false}
            dragConstraints={isMobileViewport ? { top: 0, bottom: 420 } : undefined}
            dragElastic={isMobileViewport ? { top: 0.03, bottom: 0.35 } : undefined}
            onDragEnd={isMobileViewport ? (_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 700) close();
            } : undefined}
            className="w-full min-w-0 md:max-w-md bg-card rounded-t-3xl md:rounded-3xl shadow-2xl p-6 pb-8 touch-pan-y"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
              <div>
                <h3 className="text-lg font-bold font-heading">{lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice Assistant'}</h3>
                <p className="font-tamil text-sm text-muted-foreground">{lang === 'ta' ? 'தமிழ் அல்லது ஆங்கிலத்தில் பேசுங்கள்' : 'Speak in Tamil or English'}</p>
              </div>
              <button onClick={close} aria-label={lang === 'ta' ? 'மூடு' : 'Close'} className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-full hover:bg-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mic control */}
            <div className="flex flex-col items-center py-4">
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                aria-label={recording ? (lang === 'ta' ? 'பதிவை நிறுத்து' : 'Stop recording') : (lang === 'ta' ? 'பதிவைத் தொடங்கு' : 'Start recording')}
                disabled={status === 'transcribing' || status === 'thinking'}
                className={'relative flex items-center justify-center w-20 h-20 rounded-full transition-colors ' + (recording ? 'bg-destructive text-white' : 'bg-accent text-white') + ' disabled:opacity-50'}
              >
                {recording ? <Square className="w-7 h-7" fill="currentColor" /> : <Mic className="w-9 h-9" />}
                {recording && <span className="pulse-ring absolute inset-0 rounded-full pointer-events-none" />}
              </button>
              <p className="mt-3 text-sm font-medium text-muted-foreground">
                {status === 'recording' && (lang === 'ta' ? 'பேசுங்கள்... நிறுத்த தட்டவும்' : 'Listening... tap to stop')}
                {status === 'transcribing' && (lang === 'ta' ? 'எழுத்தாக்குகிறது...' : 'Transcribing...')}
                {status === 'thinking' && (lang === 'ta' ? 'யோசிக்கிறது...' : 'Thinking...')}
                {status === 'speaking' && (lang === 'ta' ? 'பேசுகிறது...' : 'Speaking...')}
                {status === 'idle' && (lang === 'ta' ? 'பேச தட்டவும்' : 'Tap to speak')}
                {status === 'done' && (lang === 'ta' ? 'முடிந்தது' : 'Done')}
              </p>
            </div>

            {(status === 'transcribing' || status === 'thinking') && (
              <div className="flex items-center justify-center py-2 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                <span className="text-sm">{lang === 'ta' ? 'காத்திருக்கவும்...' : 'Please wait...'}</span>
              </div>
            )}

            {error && (
              <div className="mb-3 p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div>
            )}

            {transcript && (
              <div className="mb-3 p-3 rounded-xl bg-secondary">
                <p className="text-sm font-semibold text-muted-foreground mb-1">{lang === 'ta' ? 'நீங்கள் சொன்னது' : 'You said'}</p>
                <p className="text-foreground">{transcript}</p>
              </div>
            )}

            {reply && (
              <div className="mb-3 p-3 rounded-xl bg-primary/5 border border-primary/15">
                <p className="text-sm font-semibold text-primary mb-1 flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" /> {lang === 'ta' ? 'வழி பதில்' : 'Vazhi reply'}
                </p>
                <p className="text-foreground whitespace-pre-wrap break-words">{reply}</p>
              </div>
            )}

            <audio ref={audioRef} controls className="w-full mt-1 hidden" />

            {/* Text fallback */}
            {status === 'idle' && !transcript && (
              <form
                onSubmit={(e) => { e.preventDefault(); const v = e.target.elements.q.value; if (v) { e.target.elements.q.value=''; sendText(v); } }}
                className="flex gap-2 mt-2"
              >
                <input name="q" placeholder={lang === 'ta' ? 'அல்லது தட்டச்சு செய்யவும்...' : 'Or type a question...'} className="min-w-0 flex-1 h-12 px-4 rounded-full bg-muted border border-border text-base" />
                <button type="submit" aria-label={lang === 'ta' ? 'அனுப்பு' : 'Send'} className="flex items-center justify-center w-12 h-12 rounded-full bg-primary text-primary-foreground"><Send className="w-5 h-5" /></button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </VoiceContext.Provider>
  );
}