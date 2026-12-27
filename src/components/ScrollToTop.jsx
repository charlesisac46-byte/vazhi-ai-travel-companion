import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const getHashId = (hash) => {
  const rawId = hash.slice(1);

  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
};

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    const prevPathname = prevPathnameRef.current;
    if (prevPathname !== pathname) {
      try { sessionStorage.setItem('scroll:' + prevPathname, String(window.scrollY)); } catch {}
    }
    prevPathnameRef.current = pathname;

    if (hash) {
      const id = getHashId(hash);
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 50);
      return () => window.clearTimeout(timer);
    }

    if (navigationType === "POP") return;

    let saved = null;
    try { saved = sessionStorage.getItem('scroll:' + pathname); } catch {}
    if (saved != null) {
      requestAnimationFrame(() => window.scrollTo({ top: Number(saved), left: 0, behavior: "instant" }));
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, hash, navigationType]);

  return null;
}