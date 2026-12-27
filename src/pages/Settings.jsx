import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useLanguage } from '@/lib/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { requestAccount } from '@/lib/guestSession';
import BackHeader from '@/components/BackHeader';
import LanguageToggle from '@/components/LanguageToggle';
import ThemeSettingsCard from '@/components/ThemeSettingsCard';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction
} from '@/components/ui/alert-dialog';
import { Link } from 'react-router-dom';
import { Loader2, AlertTriangle, Trash2, FileText, ChevronRight, LogOut } from 'lucide-react';

export default function Settings() {
  const { lang } = useLanguage();
  const { isGuest, signOutGuest } = useAuth();
  const [user, setUser] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (!isGuest) base44.auth.me().then(setUser).catch(() => {}); }, [isGuest]);

  const handleLogout = () => {
    if (isGuest) { signOutGuest(); return; }
    if (loggingOut) return;
    setLoggingOut(true);
    setError('');
    try {
      base44.auth.logout(`${window.location.origin}/login`);
    } catch {
      setError(lang === 'ta' ? 'வெளியேற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'Could not log out. Please try again.');
      setLoggingOut(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await base44.entities.User.delete(user.id);
      base44.auth.logout('/login');
    } catch (e) {
      setError(e.message || (lang === 'ta' ? 'கணக்கை நீக்க முடியவில்லை.' : 'Could not delete account.'));
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <div className="flex items-center justify-between gap-2"><BackHeader title={lang === 'ta' ? 'அமைப்புகள்' : 'Settings'} to="/" /><LanguageToggle compact /></div>

      <div className="mt-6 bg-card rounded-2xl border border-border p-5">
        <p className="text-sm text-muted-foreground">{isGuest ? (lang === 'ta' ? 'விருந்தினர் முறை' : 'Guest mode') : (lang === 'ta' ? 'உள்நுழைந்தவர்' : 'Signed in as')}</p>
        {isGuest ? <div className="flex flex-wrap gap-2 mt-2"><Button asChild className="min-h-[44px]"><Link to="/login">{lang === 'ta' ? 'உள்நுழை' : 'Sign in'}</Link></Button><Button variant="outline" className="min-h-[44px] whitespace-normal" onClick={() => requestAccount()}>{lang === 'ta' ? 'மற்ற சாதனங்களிலும் சேமி' : 'Save across devices'}</Button></div> : <p className="font-bold font-heading mt-0.5">{user ? (user.full_name || user.email) : '...'}</p>}
      </div>

      <ThemeSettingsCard />

      <Link to="/privacy-policy" className="mt-6 flex items-center justify-between gap-3 bg-card rounded-2xl border border-border p-5 hover:border-primary transition-colors">
        <span className="inline-flex items-center gap-2 font-semibold"><FileText className="w-5 h-5 text-primary" /> {lang === 'ta' ? 'தனியுரிமைக் கொள்கை' : 'Privacy Policy'}</span>
        <ChevronRight className="w-5 h-5 text-muted-foreground" />
      </Link>

      <Button type="button" variant="outline" onClick={handleLogout} disabled={loggingOut || deleting} className="mt-6 w-full h-auto min-h-[48px] py-3 whitespace-normal text-center font-bold">
        {loggingOut ? <Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" /> : <LogOut className="w-4 h-4 mr-2 shrink-0" />}
        {lang === 'ta' ? 'வெளியேறு' : isGuest ? 'Sign out' : 'Log out'}
      </Button>

      {!isGuest && <div className="mt-6 bg-card rounded-2xl border-2 border-destructive/30 p-5">
        <h2 className="font-bold font-heading flex items-center gap-2 text-destructive"><AlertTriangle className="w-5 h-5" /> {lang === 'ta' ? 'கணக்கை நீக்கு' : 'Delete Account'}</h2>
        <p className="text-sm text-muted-foreground mt-2">
          {lang === 'ta'
            ? 'இது உங்கள் திட்டங்கள், அரட்டை வரலாறு மற்றும் அனைத்து தரவையும் நிரந்தரமாக நீக்கும். இந்த செயலை மீட்டமைக்க முடியாது.'
            : 'This will permanently delete your plans, chat history, and all your data. This action cannot be undone.'}
        </p>
        {error && <div className="mt-3 p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div>}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="w-full h-12 mt-4 font-bold" disabled={!user}>
              <Trash2 className="w-4 h-4 mr-2" /> {lang === 'ta' ? 'கணக்கை நீக்கு' : 'Delete Account'}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{lang === 'ta' ? 'இதை உறுதி செய்யவா?' : 'Are you absolutely sure?'}</AlertDialogTitle>
              <AlertDialogDescription>
                {lang === 'ta'
                  ? 'உங்கள் கணக்கு, திட்டங்கள் மற்றும் அரட்டை வரலாறு நிரந்தரமாக நீக்கப்படும். இதை மீட்க முடியாது.'
                  : 'Your account, plans, and chat history will be permanently removed. This cannot be reversed.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{lang === 'ta' ? 'ரத்து செய்' : 'Cancel'}</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                {lang === 'ta' ? 'நிரந்தரமாக நீக்கு' : 'Delete permanently'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>}
    </div>
  );
}