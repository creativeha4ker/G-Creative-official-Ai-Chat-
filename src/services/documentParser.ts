import * as pdfjsLib from 'pdfjs-dist';
import type { DocumentAttachment } from '../engine/types';

// Configure self-hosted local PDF worker so PDF reading works 100% offline
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'csv',
  'json',
  'ts',
  'tsx',
  'js',
  'jsx',
  'py',
  'java',
  'kt',
  'cpp',
  'c',
  'h',
  'html',
  'css',
  'xml',
  'yaml',
  'yml',
  'sql',
  'log',
]);

export async function parseLocalDocument(file: File): Promise<DocumentAttachment> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'pdf' || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    const maxPages = Math.min(pdf.numPages, 40);
    for (let i = 1; i <= maxPages; i += 1) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageText) {
        pages.push(`[Page ${i}]\n${pageText}`);
      }
    }

    const fullText = pages.join('\n\n').trim();
    if (!fullText) {
      throw new Error('No extractable text found in this PDF (it may be a scanned image-only PDF).');
    }

    return {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      type: 'pdf',
      sizeBytes: file.size,
      pageCount: pdf.numPages,
      textContent: fullText,
    };
  }

  if (TEXT_EXTENSIONS.has(ext) || file.type.startsWith('text/')) {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error(`"${file.name}" is empty.`);
    }

    return {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      type: ext === 'txt' || ext === 'md' ? 'txt' : 'code',
      sizeBytes: file.size,
      textContent: text,
    };
  }

  throw new Error(
    `Unsupported document format ".${ext || 'unknown'}". Supported formats: PDF, TXT, MD, CSV, JSON, and source code files.`
  );
}
