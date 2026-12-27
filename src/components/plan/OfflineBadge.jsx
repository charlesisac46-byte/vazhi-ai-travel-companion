import React from 'react';
import { Download } from 'lucide-react';
export default function OfflineBadge({ lang }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-sm font-semibold text-secondary-foreground"><Download className="w-4 h-4" />{lang === 'ta' ? 'இணையமின்றி சேமிக்கப்பட்டது' : 'Saved offline'}</span>;
}