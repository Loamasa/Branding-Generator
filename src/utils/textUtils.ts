export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function trimCollapse(s: string): string {
  return s
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function safeSetHTML(el: HTMLElement, html: string): void {
  el.innerHTML = html;

  const scripts = el.querySelectorAll('script');
  scripts.forEach(script => script.remove());

  const styles = el.querySelectorAll('style');
  styles.forEach(style => style.remove());

  const links = el.querySelectorAll('link');
  links.forEach(link => link.remove());

  const allElements = el.querySelectorAll('*');
  allElements.forEach(element => {
    const attrs = Array.from(element.attributes);
    attrs.forEach(attr => {
      if (attr.name.startsWith('on')) {
        element.removeAttribute(attr.name);
      }
    });
  });
}
