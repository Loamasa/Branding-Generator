export function normalizeWordHtml(html: string): string {
  let result = html;

  result = result.replace(/<head[\s\S]*?<\/head>/gi, '');
  result = result.replace(/<style[\s\S]*?<\/style>/gi, '');
  result = result.replace(/<script[\s\S]*?<\/script>/gi, '');
  result = result.replace(/<link[^>]*>/gi, '');
  result = result.replace(/<meta[^>]*>/gi, '');

  result = result.replace(/<\?xml[^>]*>/gi, '');
  result = result.replace(/<\/?html[^>]*>/gi, '');
  result = result.replace(/<\/?body[^>]*>/gi, '');

  // CRITICAL: Convert Word list paragraphs to <li> BEFORE removing conditional comments
  // Word uses class="MsoListParagraph*" for list items with bullets in conditional comments
  result = result.replace(/<p\s+class\s*=\s*["']?MsoListParagraph[^"']*["']?[^>]*>([\s\S]*?)<\/p>/gi, '<li>$1</li>');

  result = result.replace(/<!--\[if[^\]]*\]>[\s\S]*?<!\[endif\]-->/gi, '');
  result = result.replace(/<!\[if[^\]]*\]>[\s\S]*?<!\[endif\]>/gi, '');

  result = result.replace(/<o:p>[\s\S]*?<\/o:p>/gi, '');
  result = result.replace(/<\/?o:[^>]*>/gi, '');
  result = result.replace(/<\/?w:[^>]*>/gi, '');
  result = result.replace(/<\/?m:[^>]*>/gi, '');
  result = result.replace(/<\/?v:[^>]*>/gi, '');

  result = result.replace(/<!--StartFragment-->/gi, '');
  result = result.replace(/<!--EndFragment-->/gi, '');

  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdHeading1(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<h1>$1</h1>');
  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdHeading2(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<h2>$1</h2>');
  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdHeading3(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<h3>$1</h3>');
  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdHeading4(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<h4>$1</h4>');
  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdHeading5(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<h5>$1</h5>');
  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdHeading6(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<h6>$1</h6>');

  result = result.replace(/<p\s+class\s*=\s*(?:["']?)MdListItem(?:["']?)\s*(?:[^>]*)>(.*?)<\/p>/gis, '<li>$1</li>');

  // Detect Word bullet lists: <p> tags that contain bullet characters (•, ·, ○, etc.)
  // Also handles tab characters that Word inserts after bullets
  result = result.replace(/<p([^>]*)>[\s]*[•·○▪▫■□][\s\t]*([\s\S]*?)<\/p>/gi, '<li>$2</li>');

  result = result.replace(/class\s*=\s*["'][^"']*Mso[^"']*["']/gi, '');
  result = result.replace(/class\s*=\s*["'][^"']*Md[^"']*["']/gi, '');

  // Normalize bold tags - strip attributes to ensure clean conversion
  // CRITICAL: Use [\s\S] instead of . to match across newlines!
  // Word often inserts newlines within bold tags: <b>Text\nmore</b>
  result = result.replace(/<b\b[^>]*>([\s\S]*?)<\/b>/gi, (match, content) => {
    // Strip newlines and normalize whitespace within the bold tag
    const clean = content.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
    return `<strong>${clean}</strong>`;
  });
  result = result.replace(/<i\b[^>]*>([\s\S]*?)<\/i>/gi, (match, content) => {
    const clean = content.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
    return `<em>${clean}</em>`;
  });
  result = result.replace(/<(s|strike)\b[^>]*>([\s\S]*?)<\/\1>/gi, (match, tag, content) => {
    const clean = content.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
    return `<del>${clean}</del>`;
  });
  // Strip underline tags entirely - they're decorative, not semantic
  result = result.replace(/<u\b[^>]*>([\s\S]*?)<\/u>/gi, '$1');

  result = result.replace(/<span([^>]*?)class\s*=\s*["']?([^"'\s>]+)["']?([^>]*?)>([\s\S]*?)<\/span>/gi, (match, before, className, after, content) => {
    if (/MdStrong/i.test(className)) {
      const clean = content.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
      return `<strong>${clean}</strong>`;
    }
    if (/MdEmphasis/i.test(className)) {
      const clean = content.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
      return `<em>${clean}</em>`;
    }
    // MdUnderline removed - underlines are stripped, not preserved
    return `<span${before}${after}>${content}</span>`;
  });

  result = result.replace(/<span([^>]*?)style\s*=\s*["']([^"']*?)["']([^>]*?)>([\s\S]*?)<\/span>/gi, (match, before, style, after, content) => {
    // Normalize whitespace within span content first
    const cleanContent = content.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
    let replacement = cleanContent;
    let hasFormatting = false;

    if (/font-weight\s*:\s*(bold|700|600)/i.test(style)) {
      replacement = `<strong>${replacement}</strong>`;
      hasFormatting = true;
    }
    if (/font-style\s*:\s*italic/i.test(style)) {
      replacement = `<em>${replacement}</em>`;
      hasFormatting = true;
    }
    // REMOVED: Don't preserve underline formatting - it's not semantic in markdown
    // Underlines will be stripped entirely as they're typically decorative in Word
    if (/text-decoration\s*:\s*line-through/i.test(style)) {
      replacement = `<del>${replacement}</del>`;
      hasFormatting = true;
    }

    if (hasFormatting) {
      return replacement;
    }
    return `<span${before}${after}>${cleanContent}</span>`;
  });

  // Critical fix: Remove all newlines and normalize whitespace WITHIN tags
  // Word inserts actual newline characters in the HTML source for line wrapping
  result = result.replace(/<p([^>]*)>([\s\S]*?)<\/p>/gi, (match, attrs, content) => {
    // Remove <br> tags and replace with space
    let clean = content.replace(/<br\s*\/?>/gi, ' ');
    // Replace all newlines with spaces (this is the key fix!)
    clean = clean.replace(/\r?\n/g, ' ');
    // Collapse multiple spaces to single space
    clean = clean.replace(/\s+/g, ' ');
    // Trim
    clean = clean.trim();
    return `<p${attrs}>${clean}</p>`;
  });

  // Same treatment for list items
  result = result.replace(/<li([^>]*)>([\s\S]*?)<\/li>/gi, (match, attrs, content) => {
    let clean = content.replace(/<br\s*\/?>/gi, ' ');
    clean = clean.replace(/\r?\n/g, ' ');
    clean = clean.replace(/\s+/g, ' ');
    clean = clean.trim();
    return `<li${attrs}>${clean}</li>`;
  });

  // Same for headings
  result = result.replace(/<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attrs, content) => {
    let clean = content.replace(/<br\s*\/?>/gi, ' ');
    clean = clean.replace(/\r?\n/g, ' ');
    clean = clean.replace(/\s+/g, ' ');
    clean = clean.trim();
    return `<${tag}${attrs}>${clean}</${tag}>`;
  });

  // Convert remaining standalone <br> to normalized form
  result = result.replace(/<br\s*\/?>/gi, '<br/>');

  result = result.replace(/<div\b([^>]*)>((?:(?!<div|<p|<ul|<ol|<h[1-6]).)*?)<\/div>/gi, (match, attrs, content) => {
    const strippedContent = content.trim();
    if (strippedContent && !/<(div|p|ul|ol|li|h[1-6]|table)/i.test(strippedContent)) {
      return `<p>${strippedContent}</p>`;
    }
    return match;
  });

  result = result.replace(/\s*style\s*=\s*["'][^"']*["']/gi, '');
  result = result.replace(/\s*class\s*=\s*["'][^"']*["']/gi, '');

  result = result.replace(/<span>(.*?)<\/span>/gi, '$1');

  // CRITICAL FIX: Wrap ALL <li> tags in <ul>, including orphaned ones
  // Word often pastes list items separated by other elements (paragraphs, breaks, etc.)

  // Simple two-pass approach:
  // Pass 1: Wrap consecutive <li> groups
  result = result.replace(/(<li>[\s\S]*?<\/li>\s*)+/g, '<ul>$&</ul>');

  // Pass 2: Any <li> still outside <ul> is orphaned - wrap each one
  // We do max 5 iterations to catch all orphaned <li> tags
  for (let i = 0; i < 5; i++) {
    const beforeReplace = result;
    // Find <li> not preceded by <ul> in the last 10 chars
    result = result.replace(/(^|[^>]{0,10})<li>/gi, (match, before) => {
      return before && before.includes('<ul') ? match : `${before}<ul><li>`;
    });
    // Find </li> not followed by </ul> in the next 10 chars
    result = result.replace(/<\/li>([^<]{0,10}|$)/gi, (match, after) => {
      return after && after.startsWith('</ul>') ? match : `</li></ul>${after}`;
    });
    if (beforeReplace === result) break; // No more changes
  }

  // Merge adjacent <ul> blocks
  result = result.replace(/<\/ul>\s*<ul>/gi, '');

  result = result.replace(/^\s+|\s+$/g, '');
  result = result.replace(/\n{3,}/g, '\n\n');

  return result;
}
