import { normalizeWordHtml } from './normalizeWordHtml';

export function htmlToMarkdown(html: string): string {
  const normalizedHtml = normalizeWordHtml(html);
  const parser = new DOMParser();
  const doc = parser.parseFromString(normalizedHtml, 'text/html');

  let listContext: Array<{ type: 'ul' | 'ol', counter: number }> = [];

  function walkNode(node: Node, depth: number = 0): string {
    if (depth > 50) {
      return '';
    }

    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const element = node as HTMLElement;
    const tagName = element.tagName.toLowerCase();

    function getChildText(): string {
      let result = '';
      for (const child of Array.from(element.childNodes)) {
        result += walkNode(child, depth + 1);
      }
      return result;
    }

    switch (tagName) {
      case 'h1':
        return `# ${getChildText()}\n\n`;

      case 'h2':
        return `## ${getChildText()}\n\n`;

      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return `### ${getChildText()}\n\n`;

      case 'p':
        return `${getChildText()}\n\n`;

      case 'strong':
      case 'b':
        return `**${getChildText()}**`;

      case 'em':
      case 'i':
        return `*${getChildText()}*`;

      case 'code':
        return `\`${getChildText()}\``;

      case 'u':
        // Underlines are stripped in normalization, but if any slip through, just return plain text
        return getChildText();

      case 'del':
      case 's':
      case 'strike':
        return `~~${getChildText()}~~`;

      case 'br':
        return ' ';

      case 'ul': {
        listContext.push({ type: 'ul', counter: 0 });
        const content = getChildText();
        listContext.pop();
        return content + '\n';
      }

      case 'ol': {
        listContext.push({ type: 'ol', counter: 0 });
        const content = getChildText();
        listContext.pop();
        return content + '\n';
      }

      case 'li': {
        const indent = '  '.repeat(Math.max(0, listContext.length - 1));
        const currentList = listContext[listContext.length - 1];

        let prefix = '- ';
        if (currentList && currentList.type === 'ol') {
          currentList.counter++;
          prefix = `${currentList.counter}. `;
        }

        const content = getChildText();

        // Detect pseudo-headings: **Text:** at start of list item
        // Example: "**Overview:** Some text" -> Keep as is but user can recognize it as a subheading
        // We preserve the bold+colon pattern - it's semantic enough in markdown

        return `${indent}${prefix}${content}\n`;
      }

      default:
        return getChildText();
    }
  }

  let markdown = walkNode(doc.body);

  // Collapse multiple spaces into one
  markdown = markdown.replace(/[ \t]+/g, ' ');

  // Remove spaces before newlines
  markdown = markdown.replace(/ +\n/g, '\n');

  // Remove spaces after newlines
  markdown = markdown.replace(/\n +/g, '\n');

  // Collapse multiple consecutive newlines to max 2
  markdown = markdown.replace(/\n{3,}/g, '\n\n');

  markdown = markdown.trim();

  return markdown;
}
