import { useEffect } from 'react';

// Ensures the first <main> on each page is the skip target, without editing every page.
const ensureTarget = () => {
  if (document.getElementById('main-content')) return;
  const main = document.querySelector('main');
  if (main) main.id = 'main-content';
};

export const SkipLink = () => {
  useEffect(() => {
    ensureTarget();
    const obs = new MutationObserver(ensureTarget);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);
  const skip = (e: React.MouseEvent<HTMLAnchorElement>) => {
    ensureTarget();
    const target = document.getElementById('main-content');
    if (!target) return;
    e.preventDefault();
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
    target.scrollIntoView();
  };
  return (
    <a
      href="#main-content"
      onClick={skip}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
    >
      Pular para o conteúdo principal
    </a>
  );
};
