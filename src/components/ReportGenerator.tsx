import React, { useState, useRef, useEffect } from 'react';
import { FileText, Download } from 'lucide-react';
import { processPaste, insertAtCursor } from '../utils/pasteHandler';
import { parseBlocks, Block, extractFormatting, formatInline } from '../utils/markdownParser';
import { exportToPDF } from '../utils/pdfExporterPdfMake';

export function ReportGenerator() {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [date, setDate] = useState('');
  const [fontFamily, setFontFamily] = useState<'brand' | 'mono'>('brand');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Initialize date to today on mount
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setDate(today);
  }, []);

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();

    const clipboardData = e.clipboardData;
    const html = clipboardData.getData('text/html');
    const plain = clipboardData.getData('text/plain');

    const markdown = processPaste(html, plain);

    // Insert at cursor position with smart spacing
    if (textareaRef.current) {
      insertAtCursor(textareaRef.current, markdown);
      setContent(textareaRef.current.value);
    }
  };

  const handleExport = async () => {
    // Validation
    if (!title.trim()) {
      setStatus('Please enter a report title');
      setTimeout(() => setStatus(''), 3000);
      return;
    }

    if (!content.trim()) {
      setStatus('Please add some content');
      setTimeout(() => setStatus(''), 3000);
      return;
    }

    // Export PDF
    try {
      setStatus('Generating PDF...');
      await exportToPDF({
        title,
        author: author || 'Anonymous',
        date: date || new Date().toISOString().split('T')[0],
        content,
        fontFamily
      });
      setStatus('PDF exported successfully!');
      setTimeout(() => setStatus(''), 3000);
    } catch (error) {
      setStatus('Error exporting PDF');
      setTimeout(() => setStatus(''), 3000);
    }
  };

  // Parse content for preview
  const blocks = content ? parseBlocks(content) : [];

  // Convert inline markdown to HTML for preview
  const inlineToHtml = (text: string): string => {
    const segments = extractFormatting(text);
    return segments.map(seg => {
      let html = seg.text;
      if (seg.bold) html = `<strong>${html}</strong>`;
      if (seg.italic) html = `<em>${html}</em>`;
      if (seg.code) html = `<code class="bg-gray-100 px-1 rounded">${html}</code>`;
      return html;
    }).join('');
  };

  // Render preview block as HTML
  const renderBlock = (block: Block, index: number) => {
    const key = `block-${index}`;

    switch (block.type) {
      case 'h1':
        return (
          <h1 key={key} className="text-3xl font-bold text-gray-900 mt-8 mb-3 first:mt-0"
              dangerouslySetInnerHTML={{ __html: inlineToHtml(block.content) }} />
        );
      case 'h2':
        return (
          <h2 key={key} className="text-2xl font-bold text-gray-900 mt-6 mb-3"
              dangerouslySetInnerHTML={{ __html: inlineToHtml(block.content) }} />
        );
      case 'h3':
        return (
          <h3 key={key} className="text-xl font-semibold text-gray-900 mt-5 mb-2"
              dangerouslySetInnerHTML={{ __html: inlineToHtml(block.content) }} />
        );
      case 'p':
        return (
          <p key={key} className="text-base text-gray-700 mb-3 leading-relaxed"
             dangerouslySetInnerHTML={{ __html: inlineToHtml(block.content) }} />
        );
      case 'ul':
        return (
          <ul key={key} className="list-disc list-inside mb-4 space-y-1">
            {block.items?.map((item, idx) => (
              <li key={idx} className="text-gray-700"
                  dangerouslySetInnerHTML={{ __html: inlineToHtml(item.content) }}>
                {item.children && item.children.length > 0 && (
                  <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                    {item.children.map((child, childIdx) => (
                      <li key={childIdx}
                          dangerouslySetInnerHTML={{ __html: inlineToHtml(child.content) }} />
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        );
      case 'ol':
        return (
          <ol key={key} className="list-decimal list-inside mb-4 space-y-1">
            {block.items?.map((item, idx) => (
              <li key={idx} className="text-gray-700"
                  dangerouslySetInnerHTML={{ __html: inlineToHtml(item.content) }}>
                {item.children && item.children.length > 0 && (
                  <ol className="list-decimal list-inside ml-6 mt-1 space-y-1">
                    {item.children.map((child, childIdx) => (
                      <li key={childIdx}
                          dangerouslySetInnerHTML={{ __html: inlineToHtml(child.content) }} />
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ol>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Report Generator</h2>
        <p className="text-gray-600">
          Create professional reports from Word content with automatic formatting
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form Section */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Report Information</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="Enter report title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Author
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Font Family
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value as 'brand' | 'mono')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="brand">Brand (Sans-serif)</option>
                  <option value="mono">Monospace</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Content</h3>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onPaste={handlePaste}
              placeholder="Paste Word content here or type directly..."
              className="w-full h-64 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none font-mono text-sm"
            />
            <p className="mt-2 text-xs text-gray-500">
              Paste from Word to automatically convert to Markdown
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleExport}
              disabled={!title.trim() || !content.trim()}
              className="bg-slate-900 hover:bg-slate-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium inline-flex items-center space-x-2 transition-colors"
            >
              <Download className="w-5 h-5" />
              <span>Export PDF</span>
            </button>

            {/* Validation feedback */}
            {(!title.trim() || !content.trim()) && (
              <p className="text-sm text-gray-600">
                {!title.trim() && !content.trim()
                  ? '⚠️ Please enter both a title and content to enable export'
                  : !title.trim()
                  ? '⚠️ Please enter a title to enable export'
                  : '⚠️ Please enter content to enable export'}
              </p>
            )}

            {status && (
              <p className={`text-sm ${status.includes('success') ? 'text-green-600' : 'text-red-600'}`}>
                {status}
              </p>
            )}
          </div>
        </div>

        {/* Preview Section */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Preview</h3>

            <div
              className="relative h-[600px] border border-gray-100 rounded-lg bg-gray-50 overflow-hidden"
              style={{ fontFamily: fontFamily === 'brand' ? 'var(--brand-font)' : 'var(--brand-mono)' }}
            >
              {/* Header Branding - Fixed at top */}
              <div className="absolute top-0 right-0 px-6 py-4 z-10 flex items-center gap-[5.67px]">
                <span className="text-[9pt] text-slate-600 font-normal leading-none">Powered by Veridaq</span>
                <img
                  src="/Veridaq_Logo_Cropped.png"
                  alt="Veridaq Logo"
                  className="w-[13px] h-[13px] object-contain"
                />
              </div>

              {/* Scrollable Content Area */}
              <div className="h-full overflow-auto">
                <div className="p-6 pt-12 min-h-full flex flex-col">
                  {blocks.length > 0 ? (
                    <>
                      {/* Title Header */}
                      {title && (
                        <div className="mb-6 pb-4 border-b-2 border-orange-500">
                          <h1 className="text-4xl font-bold text-slate-800 mb-2">{title}</h1>
                          <div className="text-sm text-slate-600 space-y-1">
                            {author && author !== 'Anonymous' && <div>Author: {author}</div>}
                            {date && <div>Date: {date}</div>}
                          </div>
                        </div>
                      )}

                      {/* Content */}
                      <div className="prose prose-sm max-w-none flex-grow">
                        {blocks.map((block, index) => renderBlock(block, index))}
                      </div>

                      {/* Footer Branding */}
                      <div className="mt-8 pt-3 border-t border-slate-100 text-xs text-slate-500">
                        Generated with Veridaq
                      </div>
                    </>
                  ) : (
                    <div className="flex-grow flex items-center justify-center text-gray-400">
                      <div className="text-center">
                        <FileText className="w-16 h-16 mx-auto mb-3 opacity-50" />
                        <p className="text-lg">Preview will appear here</p>
                        <p className="text-sm mt-1">Add content to see your report</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
