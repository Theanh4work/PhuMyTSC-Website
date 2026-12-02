import { Button, InputNumber, Select, Space, Tooltip, Alert, Modal, Input, Radio } from 'antd';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Columns3,
  Eye,
  Italic,
  List,
  ListOrdered,
  Minus,
  Minimize2,
  Maximize2,
  Plus,
  Rows3,
  Table2,
  Underline,
  RotateCcw,
  RotateCw,
  Eraser,
  Subscript,
  Superscript,
  Type,
  Paintbrush,
  Link,
  Image,
  Video,
  Monitor,
  Smartphone,
  Edit3,
  Info,
} from 'lucide-react';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import './LegacyHtmlEditor.css';

const EMPTY_HTML = '<p><br></p>';
const LARGE_IMAGE_WARNING_BYTES = 1024 * 1024;
const COMPRESSED_IMAGE_TARGET_BYTES = 160 * 1024;
const COMPRESSED_IMAGE_MAX_EDGE = 1800;

const dataUrlToBlob = async (dataUrl) => {
  const response = await fetch(dataUrl);
  return response.blob();
};

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error || new Error('Không đọc được ảnh'));
  reader.readAsDataURL(blob);
});

const canvasToBlob = (canvas, type, quality) => new Promise((resolve) => {
  canvas.toBlob(resolve, type, quality);
});

const loadImageBitmap = async (blob) => {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close?.() };
    } catch (_error) {
      // Fall back to the Image decoder used by older Electron builds.
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Không giải mã được ảnh'));
      image.src = objectUrl;
    });
    return {
      image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
};

const compressImageBlob = async (sourceBlob) => {
  if (!sourceBlob?.type?.startsWith('image/')) return sourceBlob;
  if (sourceBlob.size <= COMPRESSED_IMAGE_TARGET_BYTES) return sourceBlob;
  // Keep animated and vector images intact instead of flattening their content.
  if (sourceBlob.type === 'image/gif' || sourceBlob.type === 'image/svg+xml') return sourceBlob;

  let decoded;
  try {
    decoded = await loadImageBitmap(sourceBlob);
    if (!decoded.width || !decoded.height) return sourceBlob;

    let scale = Math.min(1, COMPRESSED_IMAGE_MAX_EDGE / Math.max(decoded.width, decoded.height));
    let quality = 0.84;
    let bestBlob = sourceBlob;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return sourceBlob;

    for (let attempt = 0; attempt < 14; attempt += 1) {
      canvas.width = Math.max(1, Math.round(decoded.width * scale));
      canvas.height = Math.max(1, Math.round(decoded.height * scale));
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(decoded.image, 0, 0, canvas.width, canvas.height);
      const encoded = await canvasToBlob(canvas, 'image/webp', quality);
      if (!encoded) break;
      if (encoded.size < bestBlob.size) bestBlob = encoded;
      if (encoded.size <= COMPRESSED_IMAGE_TARGET_BYTES) return encoded;

      if (quality > 0.54) {
        quality = Math.max(0.5, quality - 0.08);
      } else {
        scale *= 0.84;
        quality = 0.78;
      }
    }
    return bestBlob;
  } catch (_error) {
    return sourceBlob;
  } finally {
    decoded?.cleanup?.();
  }
};

export const compressInlineImagesInHtml = async (html) => {
  if (!html || !/<img\b/i.test(html)) return html || '';
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const inlineImages = Array.from(parsed.querySelectorAll('img'))
    .filter((image) => image.getAttribute('src')?.startsWith('data:image/'));

  for (const image of inlineImages) {
    try {
      const sourceBlob = await dataUrlToBlob(image.getAttribute('src'));
      const compressedBlob = await compressImageBlob(sourceBlob);
      if (compressedBlob && compressedBlob !== sourceBlob && compressedBlob.size < sourceBlob.size) {
        image.setAttribute('src', await blobToDataUrl(compressedBlob));
      }
    } catch (_error) {
      // Keep the original image when it cannot be decoded locally.
    }
  }

  return parsed.body.innerHTML;
};

const getInlineImageSize = (source) => {
  if (!source?.startsWith('data:image/')) return 0;
  const commaIndex = source.indexOf(',');
  if (commaIndex < 0) return 0;

  const metadata = source.slice(0, commaIndex);
  const imageData = source.slice(commaIndex + 1);
  if (/;base64/i.test(metadata)) {
    const normalizedBase64 = imageData.replace(/\s/g, '');
    const base64Length = normalizedBase64.length;
    const padding = normalizedBase64.endsWith('==') ? 2 : normalizedBase64.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((base64Length * 3) / 4) - padding);
  }

  try {
    return new Blob([decodeURIComponent(imageData)]).size;
  } catch (_error) {
    return 0;
  }
};

export const findInlineImages = (html) => {
  if (!html || !/<img\b/i.test(html)) return [];
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  return Array.from(parsed.querySelectorAll('img'))
    .map((image, index) => ({ index, size: getInlineImageSize(image.getAttribute('src')) }))
    .filter((image) => image.size > 0);
};

const CENTERABLE_MEDIA_SELECTOR = 'img,svg,video,iframe,object,embed,canvas,picture';

const isCenteredBlock = (element) => {
  if (!element || element === element.ownerDocument?.body) return false;
  if (element.tagName === 'CENTER') return true;
  if ((element.getAttribute('align') || '').trim().toLowerCase() === 'center') return true;
  return (element.style?.textAlign || '').trim().toLowerCase() === 'center';
};

const hasMeaningfulNodes = (fragment) => {
  if (fragment.textContent?.trim()) return true;
  return Array.from(fragment.childNodes).some((node) => (
    node.nodeType === 1 && !['BR', 'WBR'].includes(node.tagName)
  ));
};

const centeredMediaWrapper = (doc) => {
  const wrapper = doc.createElement('div');
  wrapper.setAttribute('data-cms-centered-media', '1');
  wrapper.setAttribute('style', 'display:flex;justify-content:center;align-items:center;width:100%;max-width:100%;');
  return wrapper;
};

/**
 * Convert text-align centered media into a flex wrapper. Website typography CSS
 * displays images as block elements, which ignores text-align on the parent.
 */
export const centerAlignedMediaInHtml = (html) => {
  if (!html || !/<\s*(img|svg|video|iframe|object|embed|canvas|picture)\b/i.test(html)) return html || '';

  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const mediaElements = Array.from(parsed.body.querySelectorAll(CENTERABLE_MEDIA_SELECTOR));

  mediaElements.forEach((media) => {
    let alignmentBlock = media.parentElement;
    let isCentered = false;
    while (alignmentBlock && alignmentBlock !== parsed.body) {
      if (isCenteredBlock(alignmentBlock)) {
        isCentered = true;
        break;
      }
      if (alignmentBlock.style?.display === 'flex' && alignmentBlock.style?.justifyContent === 'center') {
        return;
      }
      alignmentBlock = alignmentBlock.parentElement;
    }
    if (!isCentered || media.closest('[data-cms-centered-media]')) return;

    const target = media.closest('a') || media;
    const block = target.closest('p,h1,h2,h3,h4,h5,h6,div,li,td,th,blockquote,figure,section,article,body') || parsed.body;
    const afterRange = parsed.createRange();
    afterRange.selectNodeContents(block);
    afterRange.setStartAfter(target);
    const after = afterRange.extractContents();

    const beforeRange = parsed.createRange();
    beforeRange.selectNodeContents(block);
    beforeRange.setEndBefore(target);
    const before = beforeRange.extractContents();

    const wrapper = centeredMediaWrapper(parsed);
    wrapper.appendChild(target);

    if (/^(P|H[1-6])$/.test(block.tagName)) {
      const siblings = [];
      if (hasMeaningfulNodes(before)) {
        const beforeBlock = block.cloneNode(false);
        beforeBlock.appendChild(before);
        siblings.push(beforeBlock);
      }
      siblings.push(wrapper);
      if (hasMeaningfulNodes(after)) {
        const afterBlock = block.cloneNode(false);
        afterBlock.appendChild(after);
        siblings.push(afterBlock);
      }
      block.replaceWith(...siblings);
    } else {
      block.replaceChildren(before, wrapper, after);
    }
  });

  return parsed.body.innerHTML;
};

const findLargeInlineImages = (html) => findInlineImages(html)
  .filter((image) => image.size > LARGE_IMAGE_WARNING_BYTES);

const formatFileSize = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const stripImageWarningMarker = (html) => {
  if (!html?.includes('data-cms-large-image-warning')) return html || '';
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  parsed.querySelectorAll('[data-cms-large-image-warning]').forEach((image) => {
    image.removeAttribute('data-cms-large-image-warning');
    image.classList.remove('large-image-warning-target');
  });
  return parsed.body.innerHTML;
};

const FONT_OPTIONS = [
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Arial', label: 'Arial' },
  { value: 'Tahoma', label: 'Tahoma' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Courier New', label: 'Courier New' },
];

const SIZE_OPTIONS = [
  { value: '12px', label: '12px' },
  { value: '14px', label: '14px' },
  { value: '16px', label: '16px' },
  { value: '18px', label: '18px' },
  { value: '20px', label: '20px' },
  { value: '24px', label: '24px' },
  { value: '28px', label: '28px' },
  { value: '32px', label: '32px' },
];

const normalizeEmpty = (html) => (html === EMPTY_HTML ? '' : html || '');

const closestCell = (node) => {
  if (!node) return null;
  const element = node.nodeType === 1 ? node : node.parentElement;
  return element?.closest?.('td,th') || null;
};

const getSelectedCell = (doc) => {
  const selection = doc.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  return closestCell(selection.anchorNode);
};

const getCurrentBlock = (doc) => {
  const selection = doc.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const node = selection.anchorNode;
  const element = node?.nodeType === 1 ? node : node?.parentElement;
  return element?.closest?.('p,div,li,td,th,h1,h2,h3,h4,h5,h6') || element;
};

const LegacyHtmlEditor = forwardRef(({
  value,
  onChange,
  placeholder = 'Nhập nội dung HTML...',
  minHeight = '260px',
  draftId,
}, ref) => {
  const rootRef = useRef(null);
  const iframeRef = useRef(null);
  const latestValueRef = useRef(null);
  const savedRangeRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const imageScanTimeoutRef = useRef(null);
  const imageHighlightTimeoutRef = useRef(null);

  const [mode, setMode] = useState('visual');
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Custom states
  const [viewMode, setViewMode] = useState('edit'); // 'edit' | 'desktop' | 'mobile'
  const [charCount, setCharCount] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [lastSaved, setLastSaved] = useState(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [draftContent, setDraftContent] = useState('');
  const [editorHeight, setEditorHeight] = useState(null);
  const [largeInlineImages, setLargeInlineImages] = useState([]);

  useEffect(() => {
    if (editorHeight === null && minHeight) {
      setEditorHeight(parseInt(minHeight) || 260);
    }
  }, [minHeight, editorHeight]);

  const [promptState, setPromptState] = useState({
    visible: false,
    title: '',
    description: '',
    value: '',
    type: '',
    callback: null,
  });

  const handlePromptOk = () => {
    if (promptState.callback) {
      promptState.callback(promptState.value);
    }
    setPromptState((prev) => ({ ...prev, visible: false }));
  };

  const draftKey = `legacy-draft-${draftId || (placeholder ? placeholder.replace(/[^a-zA-Z0-9]/g, '') : 'default')}`;

  const triggerAutoSave = useCallback((html) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      const normalized = normalizeEmpty(html);
      if (normalized) {
        localStorage.setItem(draftKey, normalized);
        const now = new Date();
        setLastSaved(now.toLocaleTimeString());
      }
    }, 1500);
  }, [draftKey]);

  const emitChange = useCallback((html) => {
    const normalized = normalizeEmpty(stripImageWarningMarker(html));
    latestValueRef.current = normalized;
    onChange?.(normalized);
    triggerAutoSave(normalized);
  }, [onChange, triggerAutoSave]);

  const scheduleImageScan = useCallback((html) => {
    if (imageScanTimeoutRef.current) clearTimeout(imageScanTimeoutRef.current);
    imageScanTimeoutRef.current = setTimeout(() => {
      setLargeInlineImages(findLargeInlineImages(html));
    }, 250);
  }, []);

  const getDoc = useCallback(() => iframeRef.current?.contentDocument || null, []);

  const saveSelection = useCallback(() => {
    const doc = getDoc();
    const selection = doc?.getSelection?.();
    if (!selection || selection.rangeCount === 0) return;
    savedRangeRef.current = selection.getRangeAt(0).cloneRange();
  }, [getDoc]);

  const restoreSelection = useCallback(() => {
    const doc = getDoc();
    const selection = doc?.getSelection?.();
    if (!doc || !selection || !savedRangeRef.current) return;
    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
  }, [getDoc]);

  const updateStats = useCallback(() => {
    const doc = getDoc();
    if (doc && doc.body) {
      const text = doc.body.innerText || '';
      const cleanText = text.trim();
      setCharCount(cleanText.length);
      setWordCount(cleanText === '' ? 0 : cleanText.split(/\s+/).filter(Boolean).length);
    }
  }, [getDoc]);

  const writeEditorDocument = useCallback((html) => {
    const doc = getDoc();
    if (!doc) return;

    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <style>
    html, body {
      min-height: 100%;
      margin: 0;
      padding: 0;
      background: #fff;
      color: #0f172a;
      font-family: "Times New Roman", Times, Arial, sans-serif;
      font-size: 14px;
      line-height: 1.6;
    }
    body {
      box-sizing: border-box;
      min-height: ${minHeight};
      padding: 14px 16px;
      outline: none;
    }
    body:empty::before {
      content: attr(data-placeholder);
      color: #94a3b8;
      font-style: italic;
    }
    table {
      border-collapse: collapse;
    }
    td, th {
      min-width: 24px;
      min-height: 18px;
    }
    table[data-editor-table="1"] td,
    table[data-editor-table="1"] th {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
    }
    img {
      max-width: 100%;
      height: auto;
      cursor: pointer;
      transition: outline 0.1s;
    }
    img:hover {
      outline: 2px dashed #1677ff;
    }
    img.selected-image {
      outline: 2px solid #1677ff;
    }
    img.large-image-warning-target {
      outline: 5px solid #e11d48 !important;
      outline-offset: 3px;
      box-shadow: 0 0 0 8px rgba(225, 29, 72, 0.2);
      animation: large-image-warning-pulse 0.8s ease-in-out 3;
    }
    @keyframes large-image-warning-pulse {
      50% { outline-color: #f59e0b; box-shadow: 0 0 0 12px rgba(245, 158, 11, 0.25); }
    }
  </style>
</head>
<body contenteditable="${viewMode === 'edit' ? 'true' : 'false'}" data-placeholder="${placeholder.replace(/"/g, '&quot;')}">${html || ''}</body>
</html>`);
    doc.close();
    
    if (viewMode === 'edit') {
      doc.designMode = 'on';
    } else {
      doc.designMode = 'off';
    }

    const sync = () => {
      const html = doc.body.innerHTML;
      emitChange(html);
      scheduleImageScan(html);
      updateStats();
    };

    const syncSelection = () => saveSelection();
    
    const handleKeyDown = (event) => {
      if (!(event.metaKey || event.ctrlKey)) return;

      const key = event.key.toLowerCase();
      if (key === 'b') {
        event.preventDefault();
        exec('bold');
      } else if (key === 'i') {
        event.preventDefault();
        exec('italic');
      } else if (key === 'u') {
        event.preventDefault();
        exec('underline');
      } else if (key === 'a') {
        event.preventDefault();
        const selection = doc.getSelection();
        if (selection) {
          selection.selectAllChildren(doc.body);
        }
      } else if (key === 'z') {
        event.preventDefault();
        exec('undo');
      } else if (key === 'y') {
        event.preventDefault();
        exec('redo');
      }
    };

    const handleDocMouseMove = (e) => {
      if (e.target.tagName === 'IMG') {
        const img = e.target;
        const rect = img.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
        if (offsetX > rect.width * 0.7 && offsetY > rect.height * 0.7) {
          img.style.cursor = 'se-resize';
        } else {
          img.style.cursor = 'pointer';
        }
      }
    };

    const handleDocMouseDown = (e) => {
      if (e.target.tagName === 'IMG') {
        const img = e.target;
        const rect = img.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
        
        if (offsetX > rect.width * 0.7 && offsetY > rect.height * 0.7) {
          e.preventDefault();
          const startWidth = rect.width;
          const startX = e.clientX;
          
          const onDrag = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const newWidth = Math.max(30, startWidth + deltaX);
            img.style.width = `${newWidth}px`;
            img.style.height = 'auto';
          };
          
          const onRelease = () => {
            doc.removeEventListener('mousemove', onDrag);
            doc.removeEventListener('mouseup', onRelease);
            sync();
          };
          
          doc.addEventListener('mousemove', onDrag);
          doc.addEventListener('mouseup', onRelease);
        } else {
          doc.querySelectorAll('img').forEach((im) => im.classList.remove('selected-image'));
          img.classList.add('selected-image');
        }
      } else {
        doc.querySelectorAll('img').forEach((im) => im.classList.remove('selected-image'));
      }
    };

    const handlePaste = async (event) => {
      const clipboard = event.clipboardData;
      const pastedHtml = clipboard?.getData('text/html') || '';
      const pastedFiles = Array.from(clipboard?.items || [])
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter(Boolean);
      const pastedHasInlineImages = /<img\b[^>]*src\s*=\s*["']?data:image\//i.test(pastedHtml);
      if (!pastedHasInlineImages && pastedFiles.length === 0) {
        setTimeout(sync, 0);
        return;
      }

      event.preventDefault();
      const selection = doc.getSelection();
      const pasteRange = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : savedRangeRef.current?.cloneRange?.();
      const parsedClipboard = new DOMParser().parseFromString(pastedHtml || '', 'text/html');
      const pastedImageNodes = Array.from(parsedClipboard.querySelectorAll('img'));
      let nextFileIndex = 0;
      const localSourcePattern = /^(?:file:|blob:|cid:|)$/i;

      for (const image of pastedImageNodes) {
        const source = image.getAttribute('src') || '';
        if (source.startsWith('data:image/')) continue;
        if (pastedFiles.length && localSourcePattern.test(source)) {
          const file = pastedFiles[nextFileIndex++];
          if (file) {
            const compressedFile = await compressImageBlob(file);
            image.setAttribute('src', await blobToDataUrl(compressedFile));
          }
        }
      }

      if (pastedImageNodes.length === 0 && pastedFiles.length) {
        for (const file of pastedFiles) {
          const compressedFile = await compressImageBlob(file);
          const image = parsedClipboard.createElement('img');
          image.src = await blobToDataUrl(compressedFile);
          parsedClipboard.body.appendChild(image);
        }
      }

      const embeddedStyles = Array.from(parsedClipboard.head.querySelectorAll('style'))
        .map((style) => style.outerHTML)
        .join('');
      const compressedBody = await compressInlineImagesInHtml(parsedClipboard.body.innerHTML);
      const htmlToInsert = `${embeddedStyles}${compressedBody}`;
      iframeRef.current?.contentWindow?.focus();
      const activeSelection = doc.getSelection();
      if (activeSelection) {
        activeSelection.removeAllRanges();
        if (pasteRange && doc.body.contains(pasteRange.commonAncestorContainer)) {
          activeSelection.addRange(pasteRange);
        } else {
          const endRange = doc.createRange();
          endRange.selectNodeContents(doc.body);
          endRange.collapse(false);
          activeSelection.addRange(endRange);
        }
      }
      doc.execCommand('insertHTML', false, htmlToInsert);
      sync();
    };

    doc.body.addEventListener('input', sync);
    doc.body.addEventListener('blur', sync);
    doc.body.addEventListener('mouseup', syncSelection);
    doc.body.addEventListener('keyup', syncSelection);
    doc.addEventListener('selectionchange', syncSelection);
    doc.body.addEventListener('keydown', handleKeyDown);
    doc.body.addEventListener('paste', handlePaste);
    doc.addEventListener('mousemove', handleDocMouseMove);
    doc.addEventListener('mousedown', handleDocMouseDown);

    // Update initial stats
    setTimeout(updateStats, 100);
    scheduleImageScan(doc.body.innerHTML);
  }, [emitChange, getDoc, minHeight, placeholder, scheduleImageScan, viewMode, updateStats]);

  // Sync draft check
  useEffect(() => {
    const savedDraft = localStorage.getItem(draftKey);
    if (savedDraft && savedDraft !== value && savedDraft !== EMPTY_HTML && savedDraft !== '') {
      setHasDraft(true);
      setDraftContent(savedDraft);
    }
  }, [draftKey, value]);

  // Clean draft if it matches value (e.g. form submitted)
  useEffect(() => {
    const savedDraft = localStorage.getItem(draftKey);
    if (savedDraft && (savedDraft === value || value === '')) {
      localStorage.removeItem(draftKey);
      setHasDraft(false);
    }
  }, [value, draftKey]);

  useEffect(() => {
    if (mode !== 'visual') {
      latestValueRef.current = value || '';
      const cleanText = (value || '').replace(/<[^>]*>/g, '').trim();
      setCharCount(cleanText.length);
      setWordCount(cleanText === '' ? 0 : cleanText.split(/\s+/).filter(Boolean).length);
      return;
    }
    
    const doc = getDoc();
    const isDocEmpty = !doc || !doc.body || doc.body.innerHTML === '' || doc.body.innerHTML === EMPTY_HTML;
    
    // Do not rewrite the iframe on every controlled value echo from the parent.
    // Rewriting here resets the browser selection, which makes the caret lose focus after each typed character.
    if ((value || '') !== latestValueRef.current || isDocEmpty) {
      writeEditorDocument(value || latestValueRef.current || '');
      latestValueRef.current = value || latestValueRef.current || '';
    }
  }, [mode, value, writeEditorDocument, getDoc]);

  // Update contenteditable state when viewMode changes
  useEffect(() => {
    const doc = getDoc();
    if (doc && doc.body) {
      doc.body.contentEditable = viewMode === 'edit' ? 'true' : 'false';
    }
  }, [viewMode, getDoc]);

  // Clean up auto-save timeout
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (imageScanTimeoutRef.current) clearTimeout(imageScanTimeoutRef.current);
      if (imageHighlightTimeoutRef.current) clearTimeout(imageHighlightTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (mode === 'source') scheduleImageScan(value || '');
  }, [mode, value, scheduleImageScan]);

  const focusLargeInlineImage = useCallback((imageIndex) => {
    setMode('visual');
    setViewMode('edit');
    setTimeout(() => {
      const doc = getDoc();
      const image = doc?.body?.querySelectorAll('img')?.[imageIndex];
      if (!image) return;

      if (imageHighlightTimeoutRef.current) clearTimeout(imageHighlightTimeoutRef.current);
      doc.querySelectorAll('[data-cms-large-image-warning]').forEach((node) => {
        node.removeAttribute('data-cms-large-image-warning');
        node.classList.remove('large-image-warning-target');
      });
      image.setAttribute('data-cms-large-image-warning', '1');
      image.classList.add('large-image-warning-target');
      image.scrollIntoView({ behavior: 'smooth', block: 'center' });
      iframeRef.current?.contentWindow?.focus();
      imageHighlightTimeoutRef.current = setTimeout(() => {
        image.removeAttribute('data-cms-large-image-warning');
        image.classList.remove('large-image-warning-target');
      }, 4000);
    }, 120);
  }, [getDoc]);

  useImperativeHandle(ref, () => ({ focusImage: focusLargeInlineImage }), [focusLargeInlineImage]);

  const exec = (command, commandValue = null) => {
    const doc = getDoc();
    if (!doc) return;
    iframeRef.current?.contentWindow?.focus();
    restoreSelection();
    doc.execCommand(command, false, commandValue);
    saveSelection();
    const html = doc.body.innerHTML;
    emitChange(html);
    scheduleImageScan(html);
    updateStats();
  };

  const applyInlineStyle = (styleName, styleValue) => {
    const doc = getDoc();
    if (!doc) return;
    iframeRef.current?.contentWindow?.focus();
    restoreSelection();
    const selection = doc.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      const block = getCurrentBlock(doc);
      if (block) block.style[styleName] = styleValue;
      saveSelection();
      emitChange(doc.body.innerHTML);
      updateStats();
      return;
    }

    const range = selection.getRangeAt(0);
    const span = doc.createElement('span');
    span.style[styleName] = styleValue;
    try {
      range.surroundContents(span);
    } catch (_error) {
      span.appendChild(range.extractContents());
      range.insertNode(span);
    }
    selection.removeAllRanges();
    const nextRange = doc.createRange();
    nextRange.selectNodeContents(span);
    selection.addRange(nextRange);
    saveSelection();
    emitChange(doc.body.innerHTML);
    updateStats();
  };

  const insertTable = () => {
    const rows = Math.max(1, Number(tableRows) || 1);
    const cols = Math.max(1, Number(tableCols) || 1);
    const cells = Array.from({ length: cols }, () => '<td>&nbsp;</td>').join('');
    const body = Array.from({ length: rows }, () => `<tr>${cells}</tr>`).join('');
    exec('insertHTML', `<table data-editor-table="1" style="width:100%;" border="1" cellspacing="0" cellpadding="4"><tbody>${body}</tbody></table><p><br></p>`);
  };

  const addRow = () => {
    const doc = getDoc();
    const cell = doc && getSelectedCell(doc);
    const row = cell?.parentElement;
    if (!row) return;
    const clone = row.cloneNode(true);
    clone.querySelectorAll('td,th').forEach((item) => {
      item.innerHTML = '&nbsp;';
    });
    row.after(clone);
    emitChange(doc.body.innerHTML);
    updateStats();
  };

  const addColumn = () => {
    const doc = getDoc();
    const cell = doc && getSelectedCell(doc);
    const row = cell?.parentElement;
    const table = row?.closest('table');
    if (!table || !row) return;
    const index = Array.from(row.children).indexOf(cell);
    table.querySelectorAll('tr').forEach((item) => {
      const reference = item.children[index];
      const newCell = doc.createElement(reference?.tagName?.toLowerCase() === 'th' ? 'th' : 'td');
      newCell.innerHTML = '&nbsp;';
      reference?.after(newCell);
    });
    emitChange(doc.body.innerHTML);
    updateStats();
  };

  const removeRow = () => {
    const doc = getDoc();
    const cell = doc && getSelectedCell(doc);
    const row = cell?.parentElement;
    if (!row) return;
    row.remove();
    emitChange(doc.body.innerHTML);
    updateStats();
  };

  const removeColumn = () => {
    const doc = getDoc();
    const cell = doc && getSelectedCell(doc);
    const row = cell?.parentElement;
    const table = row?.closest('table');
    if (!table || !row) return;
    const index = Array.from(row.children).indexOf(cell);
    table.querySelectorAll('tr').forEach((item) => item.children[index]?.remove());
    emitChange(doc.body.innerHTML);
    updateStats();
  };

  const preventToolbarBlur = (event) => {
    event.preventDefault();
    iframeRef.current?.contentWindow?.focus();
    restoreSelection();
  };

  // Media Insertion Helpers
  const insertLink = () => {
    setPromptState({
      visible: true,
      title: "Chèn liên kết",
      description: "Nhập đường dẫn URL liên kết:",
      value: "https://",
      type: "link",
      callback: (url) => {
        if (url && url !== "https://") {
          exec('createLink', url);
        }
      }
    });
  };

  const insertImage = () => {
    setPromptState({
      visible: true,
      title: "Chèn hình ảnh",
      description: "Chọn phương thức chèn ảnh:",
      value: "1",
      type: "image-options",
      callback: (choice) => {
        if (choice === "1") {
          setTimeout(() => {
            setPromptState({
              visible: true,
              title: "Chèn hình ảnh từ URL",
              description: "Nhập đường dẫn URL của hình ảnh:",
              value: "",
              type: "image-url",
              callback: (url) => {
                if (url) {
                  exec('insertImage', url);
                }
              }
            });
          }, 100);
        } else if (choice === "2") {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/*';
          input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
              compressImageBlob(file)
                .then(blobToDataUrl)
                .then((dataUrl) => exec('insertImage', dataUrl))
                .catch(() => alert('Không thể đọc hoặc nén ảnh này. Hãy thử ảnh định dạng JPG, PNG hoặc WebP.'));
            }
          };
          input.click();
        }
      }
    });
  };

  const insertVideo = () => {
    setPromptState({
      visible: true,
      title: "Chèn video",
      description: "Nhập mã nhúng iframe video hoặc link YouTube:",
      value: "",
      type: "video",
      callback: (embedCode) => {
        if (!embedCode) return;
        const code = embedCode.trim();
        if (code.startsWith('<iframe')) {
          exec('insertHTML', code);
        } else {
          const youtubeReg = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
          const match = code.match(youtubeReg);
          if (match && match[1]) {
            const iframe = `<iframe width="100%" height="315" src="https://www.youtube.com/embed/${match[1]}" frameborder="0" allowfullscreen></iframe>`;
            exec('insertHTML', iframe);
          } else {
            alert("Không nhận diện được link video YouTube!");
          }
        }
      }
    });
  };

  const restoreDraft = () => {
    if (draftContent) {
      emitChange(draftContent);
      const doc = getDoc();
      if (doc && doc.body) {
        doc.body.innerHTML = draftContent;
      }
      scheduleImageScan(draftContent);
      setHasDraft(false);
      updateStats();
    }
  };

  const clearDraft = () => {
    localStorage.removeItem(draftKey);
    setHasDraft(false);
    setDraftContent('');
  };

  return (
    <div
      ref={rootRef}
      className={`legacy-html-editor ${isExpanded ? 'expanded' : ''}`}
      style={{ '--legacy-html-min-height': editorHeight ? `${editorHeight}px` : minHeight }}
    >
      {/* Draft restoration banner */}
      {hasDraft && (
        <Alert
          message={
            <div className="legacy-draft-alert-content">
              <span>Phát hiện bản nháp chưa lưu từ lần soạn thảo trước.</span>
              <Space size={12} className="legacy-draft-actions">
                <Button type="primary" size="small" onClick={restoreDraft}>Khôi phục bản nháp</Button>
                <Button size="small" danger onClick={clearDraft}>Xóa bản nháp</Button>
              </Space>
            </div>
          }
          type="info"
          showIcon
          closable
          onClose={clearDraft}
          className="legacy-draft-alert"
        />
      )}

      {/* --- THANH CÔNG CỤ (TOOLBAR) --- */}
      <div className="legacy-html-toolbar">
        <Space size={6} wrap>
          {/* Nhóm 1: Chế độ soạn thảo / Xem trước */}
          <Space size={2} className="legacy-toolbar-group">
            <Tooltip title="Soạn thảo trực quan">
              <Button type={mode === 'visual' && viewMode === 'edit' ? 'primary' : 'default'} icon={<Eye size={15} />} onMouseDown={preventToolbarBlur} onClick={() => { setMode('visual'); setViewMode('edit'); }} />
            </Tooltip>
            <Tooltip title="Mã HTML">
              <Button type={mode === 'source' ? 'primary' : 'default'} icon={<Code2 size={15} />} onMouseDown={preventToolbarBlur} onClick={() => setMode('source')} />
            </Tooltip>
            {mode === 'visual' && (
              <>
                <Tooltip title="Xem trước Desktop">
                  <Button type={viewMode === 'desktop' ? 'primary' : 'default'} icon={<Monitor size={15} />} onMouseDown={preventToolbarBlur} onClick={() => setViewMode('desktop')} />
                </Tooltip>
                <Tooltip title="Xem trước Mobile">
                  <Button type={viewMode === 'mobile' ? 'primary' : 'default'} icon={<Smartphone size={15} />} onMouseDown={preventToolbarBlur} onClick={() => setViewMode('mobile')} />
                </Tooltip>
              </>
            )}
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 2: Hệ thống (Undo / Redo) */}
          <Space size={2} className="legacy-toolbar-group">
            <Tooltip title="Hoàn tác (Ctrl+Z)"><Button icon={<RotateCcw size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('undo')} /></Tooltip>
            <Tooltip title="Làm lại (Ctrl+Y)"><Button icon={<RotateCw size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('redo')} /></Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 3: Định dạng chữ (Bold, Italic, Underline, Strike, Sub/Super, Xóa format) */}
          <Space size={2} className="legacy-toolbar-group">
            <Tooltip title="In đậm"><Button icon={<Bold size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('bold')} /></Tooltip>
            <Tooltip title="In nghiêng"><Button icon={<Italic size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('italic')} /></Tooltip>
            <Tooltip title="Gạch chân"><Button icon={<Underline size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('underline')} /></Tooltip>
            <Tooltip title="Gạch ngang"><Button icon={<Subscript size={15} style={{ textDecoration: 'line-through' }} />} onMouseDown={preventToolbarBlur} onClick={() => exec('strikeThrough')} /></Tooltip>
            <Tooltip title="Chỉ số dưới"><Button icon={<Subscript size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('subscript')} /></Tooltip>
            <Tooltip title="Chỉ số trên"><Button icon={<Superscript size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('superscript')} /></Tooltip>
            <Tooltip title="Xóa định dạng"><Button icon={<Eraser size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('removeFormat')} /></Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 4: Phông chữ, Kích thước, Tiêu đề */}
          <Space size={4} className="legacy-toolbar-group">
            <Tooltip title="Phông chữ">
              <Select className="legacy-html-font" options={FONT_OPTIONS} defaultValue="Times New Roman" onChange={(font) => exec('fontName', font)} />
            </Tooltip>
            <Tooltip title="Kích thước chữ">
              <Select className="legacy-html-size" options={SIZE_OPTIONS} defaultValue="14px" onChange={(size) => applyInlineStyle('fontSize', size)} />
            </Tooltip>
            <Tooltip title="Định dạng tiêu đề">
              <Select
                className="legacy-html-header-select"
                options={[
                  { value: 'p', label: 'Văn bản thường' },
                  { value: 'h1', label: 'Tiêu đề H1' },
                  { value: 'h2', label: 'Tiêu đề H2' },
                  { value: 'h3', label: 'Tiêu đề H3' },
                ]}
                placeholder="Tiêu đề"
                style={{ width: 135 }}
                onChange={(val) => exec('formatBlock', val === 'p' ? '<p>' : `<${val}>`)}
              />
            </Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 5: Màu sắc (Phân biệt rõ màu chữ / nền) */}
          <Space size={6} className="legacy-toolbar-group legacy-colors-group">
            <Tooltip title="Màu chữ">
              <div className="legacy-color-picker text-color">
                <Type size={14} />
                <input type="color" onMouseDown={preventToolbarBlur} onChange={(event) => exec('foreColor', event.target.value)} />
              </div>
            </Tooltip>
            <Tooltip title="Màu nền chữ">
              <div className="legacy-color-picker bg-color">
                <Paintbrush size={14} />
                <input type="color" onMouseDown={preventToolbarBlur} onChange={(event) => exec('backColor', event.target.value)} />
              </div>
            </Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 6: Căn lề & Danh sách */}
          <Space size={2} className="legacy-toolbar-group">
            <Tooltip title="Căn trái"><Button icon={<AlignLeft size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('justifyLeft')} /></Tooltip>
            <Tooltip title="Căn giữa"><Button icon={<AlignCenter size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('justifyCenter')} /></Tooltip>
            <Tooltip title="Căn phải"><Button icon={<AlignRight size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('justifyRight')} /></Tooltip>
            <Tooltip title="Căn đều"><Button icon={<AlignJustify size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('justifyFull')} /></Tooltip>
            <Tooltip title="Danh sách chấm"><Button icon={<List size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('insertUnorderedList')} /></Tooltip>
            <Tooltip title="Danh sách số"><Button icon={<ListOrdered size={15} />} onMouseDown={preventToolbarBlur} onClick={() => exec('insertOrderedList')} /></Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 7: Chèn đa phương tiện (Link, Image, Video) */}
          <Space size={2} className="legacy-toolbar-group">
            <Tooltip title="Chèn liên kết"><Button icon={<Link size={15} />} onMouseDown={preventToolbarBlur} onClick={insertLink} /></Tooltip>
            <Tooltip title="Chèn hình ảnh"><Button icon={<Image size={15} />} onMouseDown={preventToolbarBlur} onClick={insertImage} /></Tooltip>
            <Tooltip title="Chèn video"><Button icon={<Video size={15} />} onMouseDown={preventToolbarBlur} onClick={insertVideo} /></Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 8: Quản lý Bảng */}
          <Space size={4} className="legacy-toolbar-group legacy-table-group">
            <div className="legacy-table-dimension">
              <InputNumber min={1} max={20} size="small" value={tableRows} onChange={(next) => setTableRows(next || 1)} addonBefore={<Rows3 size={13} />} />
              <InputNumber min={1} max={20} size="small" value={tableCols} onChange={(next) => setTableCols(next || 1)} addonBefore={<Columns3 size={13} />} />
            </div>
            <Tooltip title="Chèn bảng"><Button icon={<Table2 size={15} />} onMouseDown={preventToolbarBlur} onClick={insertTable} /></Tooltip>
            <Tooltip title="Thêm dòng"><Button icon={<Plus size={15} />} onMouseDown={preventToolbarBlur} onClick={addRow} /></Tooltip>
            <Tooltip title="Thêm cột"><Button icon={<Columns3 size={15} />} onMouseDown={preventToolbarBlur} onClick={addColumn} /></Tooltip>
            <Tooltip title="Xóa dòng"><Button icon={<Minus size={15} />} onMouseDown={preventToolbarBlur} onClick={removeRow} /></Tooltip>
            <Tooltip title="Xóa cột"><Button icon={<Rows3 size={15} />} onMouseDown={preventToolbarBlur} onClick={removeColumn} /></Tooltip>
          </Space>

          <span className="legacy-html-separator" />

          {/* Nhóm 9: Phóng to / Thu nhỏ */}
          <Tooltip title={isExpanded ? 'Thu nhỏ khung soạn thảo' : 'Mở rộng khung soạn thảo'}>
            <Button
              icon={isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              onMouseDown={preventToolbarBlur}
              onClick={() => setIsExpanded((prev) => !prev)}
            />
          </Tooltip>
        </Space>
      </div>

      {largeInlineImages.length > 0 && (
        <Alert
          className="legacy-large-image-alert"
          type="warning"
          showIcon
          message={`Có ${largeInlineImages.length} ảnh nhúng lớn hơn 1 MB; ảnh sẽ được tự nén khi lưu`}
          description={(
            <Space wrap size={[4, 4]}>
              {largeInlineImages.map((image) => (
                <Button
                  key={`${image.index}-${image.size}`}
                  type="link"
                  size="small"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => focusLargeInlineImage(image.index)}
                >
                  Ảnh {image.index + 1} · {formatFileSize(image.size)}
                </Button>
              ))}
            </Space>
          )}
        />
      )}

      {/* --- VÙNG HIỂN THỊ NỘI DUNG --- */}
      <div className={`legacy-html-content-area-wrapper ${viewMode}`}>
        {viewMode === 'mobile' ? (
          <div className="legacy-mobile-device">
            <div className="mobile-top-speaker"></div>
            <div className="mobile-screen-content">
              {mode === 'source' ? (
                <div className="legacy-html-source-layout">
                  <textarea
                    className="legacy-html-source"
                    value={value || ''}
                    onChange={(event) => emitChange(event.target.value)}
                    placeholder={placeholder}
                    spellCheck={false}
                  />
                  <div className="legacy-html-preview html-preview-container" dangerouslySetInnerHTML={{ __html: value || '' }} />
                </div>
              ) : (
                <iframe ref={iframeRef} className="legacy-html-frame" title={placeholder} />
              )}
            </div>
            <div className="mobile-home-btn"></div>
          </div>
        ) : (
          <div className="legacy-desktop-frame-wrapper">
            {mode === 'source' ? (
              <div className="legacy-html-source-layout">
                <textarea
                  className="legacy-html-source"
                  value={value || ''}
                  onChange={(event) => emitChange(event.target.value)}
                  onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a') {
                      event.preventDefault();
                      event.target.select();
                    }
                  }}
                  placeholder={placeholder}
                  spellCheck={false}
                />
                <div className="legacy-html-preview html-preview-container" dangerouslySetInnerHTML={{ __html: value || '' }} />
              </div>
            ) : (
              <iframe ref={iframeRef} className="legacy-html-frame" title={placeholder} />
            )}
          </div>
        )}
      </div>

      {/* Custom drag handle for height adjustment */}
      {viewMode === 'edit' && !isExpanded && (
        <div 
          className="legacy-html-resize-handle"
          onMouseDown={(e) => {
            e.preventDefault();
            const startY = e.clientY;
            const startHeight = editorHeight || parseInt(minHeight) || 260;
            
            const handleMouseMove = (moveEvent) => {
              const deltaY = moveEvent.clientY - startY;
              setEditorHeight(Math.max(150, startHeight + deltaY));
            };
            
            const handleMouseUp = () => {
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        />
      )}

      {/* --- THANH DƯỚI CÙNG (FOOTER) --- */}
      <div className="legacy-html-footer">
        <div className="legacy-html-draft-status">
          {lastSaved ? (
            <span className="saved-success">
              <Info size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              Tự động lưu nháp: <strong style={{ color: '#2e7d32' }}>{lastSaved}</strong>
            </span>
          ) : (
            <span className="not-saved-yet">Chưa lưu nháp</span>
          )}
        </div>
        <div className="legacy-html-stats">
          <span>Ký tự: <strong>{charCount}</strong></span>
          <span className="stats-divider">|</span>
          <span>Từ: <strong>{wordCount}</strong></span>
        </div>
      </div>

      {/* Custom prompt Modal to replace unsupported window.prompt in Electron */}
      <Modal
        title={promptState.title}
        open={promptState.visible}
        onOk={handlePromptOk}
        onCancel={() => setPromptState(prev => ({ ...prev, visible: false }))}
        okText="Đồng ý"
        cancelText="Hủy"
        destroyOnClose
      >
        <div style={{ marginBottom: 12 }}>{promptState.description}</div>
        {promptState.type === 'image-options' ? (
          <Radio.Group
            value={promptState.value}
            onChange={(e) => setPromptState(prev => ({ ...prev, value: e.target.value }))}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <Radio value="1">
              Chèn bằng đường link URL ảnh (Khuyên dùng - Nhẹ, không lỗi lưu)
            </Radio>
            <Radio value="2">
              Chọn tệp ảnh từ máy tính (tự nén trước khi chèn)
            </Radio>
          </Radio.Group>
        ) : (
          <Input
            value={promptState.value}
            onChange={(e) => setPromptState(prev => ({ ...prev, value: e.target.value }))}
            placeholder="Nhập nội dung..."
            onPressEnter={handlePromptOk}
          />
        )}
      </Modal>
    </div>
  );
});

LegacyHtmlEditor.displayName = 'LegacyHtmlEditor';

export default LegacyHtmlEditor;
