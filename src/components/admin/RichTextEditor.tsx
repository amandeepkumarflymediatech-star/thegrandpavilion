'use client';

import { useEffect, useRef, useState } from 'react';
import 'ckeditor5/ckeditor5.css';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<{ getData: () => string; setData: (d: string) => void; destroy: () => Promise<unknown> } | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const initialValueRef = useRef(value);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let destroyed = false;

    async function init() {
      if (!hostRef.current) return;
      const ck = await import('ckeditor5');
      if (destroyed || !hostRef.current) return;

      const editor = await ck.ClassicEditor.create(hostRef.current, {
        licenseKey: 'GPL',
        plugins: [
          ck.Essentials,
          ck.Paragraph,
          ck.Heading,
          ck.Bold,
          ck.Italic,
          ck.Underline,
          ck.Strikethrough,
          ck.Link,
          ck.List,
          ck.BlockQuote,
          ck.Alignment,
          ck.Table,
          ck.TableToolbar,
          ck.Image,
          ck.ImageInsertViaUrl,
          ck.HorizontalLine,
          ck.RemoveFormat,
          ck.GeneralHtmlSupport,
          ck.SourceEditing,
        ],
        toolbar: {
          items: [
            'undo',
            'redo',
            '|',
            'heading',
            '|',
            'bold',
            'italic',
            'underline',
            'strikethrough',
            'removeFormat',
            '|',
            'link',
            'insertImage',
            'insertTable',
            'blockQuote',
            'horizontalLine',
            '|',
            'bulletedList',
            'numberedList',
            'alignment',
            '|',
            'sourceEditing',
          ],
          shouldNotGroupWhenFull: true,
        },
        htmlSupport: {
          allow: [
            {
              name: /.*/,
              attributes: true,
              classes: true,
              styles: true,
            },
          ],
        },
        table: {
          contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
        },
        initialData: initialValueRef.current || '',
        placeholder: placeholder || 'Write rich article content here...',
      });

      if (destroyed) {
        await editor.destroy();
        return;
      }

      editorRef.current = editor;
      editor.model.document.on('change:data', () => {
        onChangeRef.current(editor.getData());
      });
      setReady(true);
    }

    init();

    return () => {
      destroyed = true;
      const inst = editorRef.current;
      editorRef.current = null;
      if (inst) {
        inst.destroy().catch(() => null);
      }
    };
  }, [placeholder]);

  // Sync external updates (only if value differs from editor's current data)
  useEffect(() => {
    const inst = editorRef.current;
    if (!inst) return;
    if (value !== inst.getData()) {
      inst.setData(value || '');
    }
  }, [value]);

  return (
    <div className="tgp-ck-wrap rounded-xl border border-neutral-300 bg-white overflow-hidden">
      {!ready && (
        <div className="p-4 text-xs text-neutral-500">Loading CKEditor 5...</div>
      )}
      <div ref={hostRef} />
      <style jsx global>{`
        .tgp-ck-wrap .ck-editor__editable_inline {
          min-height: 260px;
          max-height: 420px;
          font-size: 0.925rem;
          line-height: 1.7;
          color: #262626;
        }
        .tgp-ck-wrap .ck-toolbar {
          border-top: 0 !important;
          border-left: 0 !important;
          border-right: 0 !important;
          background: #fcfaf5 !important;
        }
        .tgp-ck-wrap .ck-content {
          border-left: 0 !important;
          border-right: 0 !important;
          border-bottom: 0 !important;
        }
      `}</style>
    </div>
  );
}
