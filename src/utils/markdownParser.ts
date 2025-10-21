export type BlockType = 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol';

export interface ListItem {
  content: string;
  children?: ListItem[];
}

export interface Block {
  type: BlockType;
  content: string;
  items?: ListItem[];
}

export interface FormattedSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

export function parseBlocks(markdown: string): Block[] {
  if (!markdown || !markdown.trim()) {
    return [];
  }

  const blocks: Block[] = [];
  const lines = markdown.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines
    if (!trimmed) {
      i++;
      continue;
    }

    // Check for headings
    if (trimmed.startsWith('#')) {
      const match = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        const content = match[2];
        // Map h4-h6 to h3
        const type = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
        blocks.push({ type, content });
        i++;
        continue;
      }
    }

    // Check for unordered list
    if (trimmed.startsWith('- ')) {
      const { items, nextIndex } = parseList(lines, i, false);
      blocks.push({ type: 'ul', content: '', items });
      i = nextIndex;
      continue;
    }

    // Check for ordered list
    if (/^\d+\.\s/.test(trimmed)) {
      const { items, nextIndex } = parseList(lines, i, true);
      blocks.push({ type: 'ol', content: '', items });
      i = nextIndex;
      continue;
    }

    // Paragraph - collect consecutive non-empty lines
    let paragraphLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const nextLine = lines[i].trim();
      if (!nextLine || nextLine.startsWith('#') || nextLine.startsWith('- ') || /^\d+\.\s/.test(nextLine)) {
        break;
      }
      paragraphLines.push(nextLine);
      i++;
    }

    const content = paragraphLines.join(' ');
    blocks.push({ type: 'p', content });
  }

  return blocks;
}

function parseList(lines: string[], startIndex: number, ordered: boolean): { items: ListItem[], nextIndex: number } {
  const items: ListItem[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const line = lines[i];
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();

    // Check if this line is a list item
    const isUnordered = trimmed.startsWith('- ');
    const isOrdered = /^\d+\.\s/.test(trimmed);

    if (!isUnordered && !isOrdered) {
      break;
    }

    // Current level is indent 0
    if (indent === 0) {
      const content = isUnordered ? trimmed.slice(2) : trimmed.replace(/^\d+\.\s/, '');

      // Check for nested list
      const nextIndex = i + 1;
      if (nextIndex < lines.length) {
        const nextLine = lines[nextIndex];
        const nextIndent = nextLine.length - nextLine.trimStart().length;

        if (nextIndent > indent) {
          // Has children
          const nested = parseNestedList(lines, nextIndex, nextIndent);
          items.push({ content, children: nested.items });
          i = nested.nextIndex;
          continue;
        }
      }

      items.push({ content });
      i++;
    } else {
      // Nested item at root level shouldn't happen, but break if it does
      break;
    }
  }

  return { items, nextIndex: i };
}

function parseNestedList(lines: string[], startIndex: number, expectedIndent: number): { items: ListItem[], nextIndex: number } {
  const items: ListItem[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const line = lines[i];
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();

    // Stop if we're back to parent level or empty line
    if (indent < expectedIndent || !trimmed) {
      break;
    }

    // Only process items at our expected indent level
    if (indent === expectedIndent) {
      const isUnordered = trimmed.startsWith('- ');
      const isOrdered = /^\d+\.\s/.test(trimmed);

      if (!isUnordered && !isOrdered) {
        break;
      }

      const content = isUnordered ? trimmed.slice(2) : trimmed.replace(/^\d+\.\s/, '');

      // Check for deeper nesting
      const nextIndex = i + 1;
      if (nextIndex < lines.length) {
        const nextLine = lines[nextIndex];
        const nextIndent = nextLine.length - nextLine.trimStart().length;

        if (nextIndent > indent) {
          const nested = parseNestedList(lines, nextIndex, nextIndent);
          items.push({ content, children: nested.items });
          i = nested.nextIndex;
          continue;
        }
      }

      items.push({ content });
      i++;
    } else {
      // Deeper indent than expected, skip
      i++;
    }
  }

  return { items, nextIndex: i };
}


export function formatInline(text: string): string {
  let result = text;

  // Remove bold markers: **text** or __text__
  result = result.replace(/\*\*(.+?)\*\*/g, "$1");
  result = result.replace(/__(.+?)__/g, "$1");

  // Remove italic markers: *text* or _text_ (but not already processed __)
  result = result.replace(/\*(.+?)\*/g, "$1");
  result = result.replace(/(?<!_)_([^_]+?)_(?!_)/g, "$1");

  // Remove code markers: `code`
  result = result.replace(/`(.+?)`/g, "$1");

  // Remove strikethrough markers: ~~text~~
  result = result.replace(/~~(.+?)~~/g, "$1");

  return result;
}

export function extractFormatting(text: string): FormattedSegment[] {
  const segments: FormattedSegment[] = [];
  let currentIndex = 0;

  // Pattern to match all inline formatting
  const pattern = /(\*\*|__)(.*?)\1|(\*|_)(.*?)\3|`(.*?)`|~~(.*?)~~/g;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    // Add plain text before this match
    if (match.index > currentIndex) {
      const plainText = text.substring(currentIndex, match.index);
      if (plainText) {
        segments.push({ text: plainText });
      }
    }

    // Add formatted segment
    if (match[1] && match[2]) {
      // Bold: **text** or __text__
      segments.push({ text: match[2], bold: true });
    } else if (match[3] && match[4]) {
      // Italic: *text* or _text_
      segments.push({ text: match[4], italic: true });
    } else if (match[5]) {
      // Code: `text`
      segments.push({ text: match[5], code: true });
    } else if (match[6]) {
      // Strikethrough: ~~text~~ (treat as plain for now)
      segments.push({ text: match[6] });
    }

    currentIndex = match.index + match[0].length;
  }

  // Add remaining plain text
  if (currentIndex < text.length) {
    const plainText = text.substring(currentIndex);
    if (plainText) {
      segments.push({ text: plainText });
    }
  }

  return segments.length > 0 ? segments : [{ text }];
}
