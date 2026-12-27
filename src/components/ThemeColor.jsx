import { useEffect } from 'react';
import { useTheme } from 'next-themes';

export default function ThemeColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (!resolvedTheme) return;
    const color = resolvedTheme === 'dark' ? '#123C47' : '#F7F5EF';
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
      meta.setAttribute('content', color);
    });
  }, [resolvedTheme]);
  return null;
}