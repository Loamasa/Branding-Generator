import { htmlToMarkdown } from './htmlToMarkdown';
import { trimCollapse } from './textUtils';

export function processPaste(html: string, plainText: string): string {
  if (html && html.trim()) {
    const markdown = htmlToMarkdown(html);
    return markdown;
  } else {
    const cleaned = trimCollapse(plainText);
    return cleaned;
  }
}

export function insertAtCursor(textarea: HTMLTextAreaElement, text: string): void {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const currentValue = textarea.value;

  const before = currentValue.substring(0, start);
  const after = currentValue.substring(end);

  let textToInsert = text;
  let needsSpaceBefore = false;
  let needsSpaceAfter = false;

  // Check if we need space before
  if (before.length > 0 && !before.endsWith('\n') && !before.endsWith(' ')) {
    needsSpaceBefore = true;
  }

  // Check if we need space after
  if (after.length > 0 && !after.startsWith('\n') && !after.startsWith(' ')) {
    needsSpaceAfter = true;
  }

  // Add smart spacing
  if (needsSpaceBefore) {
    textToInsert = ' ' + textToInsert;
  }
  if (needsSpaceAfter && !textToInsert.endsWith('\n')) {
    textToInsert = textToInsert + ' ';
  }

  // Build new value
  const newValue = before + textToInsert + after;
  textarea.value = newValue;

  // Update cursor position to end of inserted text
  const newCursorPos = start + textToInsert.length;
  textarea.setSelectionRange(newCursorPos, newCursorPos);

  // Trigger input event so React state updates
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}
