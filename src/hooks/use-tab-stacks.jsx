import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
const roots = ['/', '/plan', '/pay-fair', '/explore', '/chat'];
const tabFor = path => roots.find(root => root === '/' ? path === '/' : path === root || path.startsWith(root + '/'));
export default function useTabStacks(sessionId) {
  const location = useLocation(), navigate = useNavigate(), type = useNavigationType();
  const stacks = useRef({}), active = useRef('/'), replay = useRef(null);
  const url = location.pathname + location.search + location.hash;
  useEffect(() => {
    const reset = () => { stacks.current = {}; active.current = '/'; replay.current = null; };
    reset(); window.addEventListener('vazhi-session', reset);
    return () => window.removeEventListener('vazhi-session', reset);
  }, [sessionId]);
  useEffect(() => {
    if (replay.current) {
      const next = replay.current.shift();
      if (next) { navigate(next); return; }
      replay.current = null;
      return;
    }
    const tab = tabFor(location.pathname) || (['/settings', '/privacy-policy'].includes(location.pathname) ? active.current : null);
    if (!tab) return;
    active.current = tab;
    const stack = stacks.current[tab] || (stacks.current[tab] = { paths: [tab], cursor: 0 });
    const index = stack.paths.lastIndexOf(url);
    if (type === 'REPLACE' && url === tab) { stack.paths = [tab]; stack.cursor = 0; }
    else if (type === 'POP' && index >= 0) stack.cursor = index;
    else if (stack.paths[stack.cursor] !== url) {
      if (type === 'REPLACE') stack.paths[stack.cursor] = url;
      else { stack.paths = [...stack.paths.slice(0, stack.cursor + 1), url]; stack.cursor++; }
    }
  }, [location.key, url, type, navigate]);
  const selectTab = tab => {
    if (replay.current) return;
    if (active.current === tab) {
      stacks.current[tab] = { paths: [tab], cursor: 0 };
      try { Object.keys(sessionStorage).filter(key => key.startsWith('scroll:' + tab)).forEach(key => sessionStorage.removeItem(key)); } catch {}
      if (url === tab) { window.scrollTo({ top: 0, left: 0 }); return; }
      navigate(tab);
      return;
    }
    const stack = stacks.current[tab] || (stacks.current[tab] = { paths: [tab], cursor: 0 });
    active.current = tab;
    const paths = stack.paths.slice(0, stack.cursor + 1);
    replay.current = paths.slice(1);
    navigate(paths[0]);
  };
  return { selectTab };
}