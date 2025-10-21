import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { TDocumentDefinitions, Content, ContentText, ContentStack, ContentOrderedList, ContentUnorderedList } from 'pdfmake/interfaces';
import { parseBlocks, Block, ListItem } from './markdownParser';

if (pdfFonts && (pdfFonts as any).pdfMake && (pdfFonts as any).pdfMake.vfs) {
  (pdfMake as any).vfs = (pdfFonts as any).pdfMake.vfs;
} else if (pdfFonts && (pdfFonts as any).vfs) {
  (pdfMake as any).vfs = (pdfFonts as any).vfs;
} else {
  (pdfMake as any).vfs = pdfFonts;
}

export interface ReportData {
  title: string;
  author: string;
  date: string;
  content: string;
  fontFamily: 'brand' | 'mono';
}

async function loadLogoAsBase64(): Promise<string | null> {
  try {
    const response = await fetch('/Veridaq_Logo_Cropped.png');
    if (!response.ok) return null;

    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Failed to load logo:', error);
    return null;
  }
}

function convertListItemsToContent(items: ListItem[]): Content[] {
  return items.map(item => {
    const itemContent: Content[] = [];

    const textParts = parseInlineFormatting(item.content);
    itemContent.push({
      text: textParts,
      style: 'listItem'
    } as ContentText);

    if (item.children && item.children.length > 0) {
      itemContent.push({
        ul: convertListItemsToContent(item.children),
        margin: [0, 2, 0, 0]
      } as ContentUnorderedList);
    }

    return itemContent.length === 1 ? itemContent[0] : {
      stack: itemContent
    } as ContentStack;
  });
}

function parseInlineFormatting(text: string): (string | { text: string; bold?: boolean; italics?: boolean })[] {
  const result: (string | { text: string; bold?: boolean; italics?: boolean })[] = [];
  let currentPos = 0;

  const boldItalicPattern = /\*\*\*(.+?)\*\*\*/g;
  const boldPattern = /\*\*(.+?)\*\*/g;
  const italicPattern = /\*(.+?)\*/g;

  const combinedPattern = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*)/g;

  let match;
  while ((match = combinedPattern.exec(text)) !== null) {
    if (match.index > currentPos) {
      result.push(text.substring(currentPos, match.index));
    }

    if (match[0].startsWith('***')) {
      result.push({ text: match[2], bold: true, italics: true });
    } else if (match[0].startsWith('**')) {
      result.push({ text: match[3], bold: true });
    } else {
      result.push({ text: match[4], italics: true });
    }

    currentPos = match.index + match[0].length;
  }

  if (currentPos < text.length) {
    result.push(text.substring(currentPos));
  }

  return result.length > 0 ? result : [text];
}

function convertBlockToContent(block: Block): Content {
  switch (block.type) {
    case 'h1':
      return {
        text: parseInlineFormatting(block.content),
        style: 'h1',
        margin: [0, 16, 0, 6]
      } as ContentText;

    case 'h2':
      return {
        text: parseInlineFormatting(block.content),
        style: 'h2',
        margin: [0, 12, 0, 6]
      } as ContentText;

    case 'h3':
      return {
        text: parseInlineFormatting(block.content),
        style: 'h3',
        margin: [0, 10, 0, 4]
      } as ContentText;

    case 'p':
      return {
        text: parseInlineFormatting(block.content),
        style: 'paragraph',
        margin: [0, 0, 0, 6]
      } as ContentText;

    case 'ul':
      return {
        ul: convertListItemsToContent(block.items || []),
        style: 'list',
        margin: [0, 0, 0, 8]
      } as ContentUnorderedList;

    case 'ol':
      return {
        ol: convertListItemsToContent(block.items || []),
        style: 'list',
        margin: [0, 0, 0, 8]
      } as ContentOrderedList;

    default:
      return { text: '' };
  }
}

export async function exportToPDF(data: ReportData): Promise<void> {
  const logoBase64 = await loadLogoAsBase64();
  const blocks = parseBlocks(data.content);
  const contentBlocks: Content[] = blocks.map(convertBlockToContent);

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [40, 60, 40, 70],

    header: function(currentPage, pageCount) {
      if (currentPage === 1) {
        const fontSize = 9;
        const logoSize = 13;
        const verticalOffset = (logoSize - fontSize) / 2;

        return {
          columns: [
            { text: '', width: '*' },
            {
              columns: [
                {
                  text: 'Powered by Veridaq',
                  fontSize: fontSize,
                  color: '#475569',
                  width: 'auto',
                  noWrap: true,
                  margin: [0, verticalOffset, 0, 0]
                },
                { text: '', width: 5.67 },
                logoBase64 ? {
                  image: logoBase64,
                  width: logoSize,
                  height: logoSize,
                  fit: [logoSize, logoSize]
                } : { text: '', width: 0 }
              ],
              columnGap: 0,
              width: 'auto'
            }
          ],
          margin: [40, 31.18, 56.69, 0],
          alignment: 'right'
        };
      }
      return null;
    },

    footer: function(currentPage, pageCount) {
      return {
        columns: [
          {
            text: 'Generated with Veridaq',
            fontSize: 9,
            color: '#64748b',
            margin: [40, 0, 0, 0]
          },
          {
            text: `Page ${currentPage} of ${pageCount}`,
            alignment: 'right',
            fontSize: 9,
            color: '#64748b',
            margin: [0, 0, 40, 0]
          }
        ],
        margin: [0, 10, 0, 20]
      };
    },

    content: [
      {
        text: data.title,
        style: 'title'
      },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: 515,
            y2: 0,
            lineWidth: 2,
            lineColor: '#f97316'
          }
        ],
        margin: [0, 10, 0, 8]
      },
      ...(data.author && data.author !== 'Anonymous' ? [{
        text: `Author: ${data.author}`,
        style: 'metadata'
      }] : []),
      {
        text: `Date: ${data.date}`,
        style: 'metadata',
        margin: [0, 0, 0, 12]
      },
      ...contentBlocks
    ],

    styles: {
      title: {
        fontSize: 20,
        bold: true,
        color: '#1e293b',
        margin: [0, 0, 0, 0]
      },
      metadata: {
        fontSize: 10,
        color: '#475569',
        margin: [0, 2, 0, 0]
      },
      h1: {
        fontSize: 20,
        bold: true,
        color: '#1e293b',
        lineHeight: 1.2
      },
      h2: {
        fontSize: 16,
        bold: true,
        color: '#1e293b',
        lineHeight: 1.3
      },
      h3: {
        fontSize: 13,
        bold: false,
        color: '#1e293b',
        lineHeight: 1.4
      },
      paragraph: {
        fontSize: 11,
        color: '#334155',
        lineHeight: 1.5
      },
      list: {
        fontSize: 11,
        color: '#334155',
        lineHeight: 1.5
      },
      listItem: {
        fontSize: 11,
        color: '#334155',
        lineHeight: 1.5
      }
    },

    defaultStyle: {
      font: 'Roboto'
    }
  };

  const filename = `Veridaq_Report_${data.date.replace(/\//g, '-').replace(/:/g, '-')}.pdf`;
  pdfMake.createPdf(docDefinition).download(filename);
}
