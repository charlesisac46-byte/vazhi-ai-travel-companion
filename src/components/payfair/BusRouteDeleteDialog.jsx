import React from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
export default function BusRouteDeleteDialog({ route, lang, deleting, error, onCancel, onConfirm }) {
  return <AlertDialog open={!!route} onOpenChange={open => { if (!open && !deleting) onCancel(); }}>
    <AlertDialogContent className="w-[calc(100%_-_2rem)] rounded-2xl">
      <AlertDialogHeader>
        <AlertDialogTitle>{lang === 'ta' ? 'இந்த வழித்தடத்தை நீக்கவா?' : 'Delete this bus route?'}</AlertDialogTitle>
        <AlertDialogDescription className="whitespace-normal break-words">{lang === 'ta' ? `${route?.number || ''} வழித்தடம் நீக்கப்படும். இதைச் செயல்தவிர்க்க முடியாது.` : `Route ${route?.number || ''} will be removed. This cannot be undone.`}</AlertDialogDescription>
      </AlertDialogHeader>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <AlertDialogFooter>
        <AlertDialogCancel className="min-h-[44px]" disabled={deleting}>{lang === 'ta' ? 'ரத்து செய்' : 'Cancel'}</AlertDialogCancel>
        <AlertDialogAction className="min-h-[44px]" disabled={deleting} onClick={e => { e.preventDefault(); onConfirm(); }}>{deleting ? (lang === 'ta' ? 'நீக்குகிறது…' : 'Deleting…') : (lang === 'ta' ? 'நீக்கு' : 'Delete')}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}