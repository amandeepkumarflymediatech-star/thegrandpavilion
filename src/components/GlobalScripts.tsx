import { load } from 'cheerio';

export function GlobalScripts({
  html,
  position,
}: {
  html: string;
  position: 'head' | 'footer';
}) {
  const trimmed = (html || '').trim();
  if (!trimmed) return null;

  const $ = load(trimmed, null, false);
  const elements: React.ReactNode[] = [];

  $.root()
    .children()
    .each((idx, el) => {
      if (!('tagName' in el) || !el.tagName) return;
      const tag = el.tagName.toLowerCase();

      const attribs = el.attribs || {};
      const key = `${position}-${idx}-${tag}`;

      if (tag === 'script') {
        const { src, type, id, async: isAsync, defer: isDefer, crossorigin, integrity, referrerPolicy, ...rest } = attribs;
        const inner = $(el).html() || '';
        const props: Record<string, unknown> = {
          ...(id && { id }),
          ...(type && { type }),
          ...(src && { src }),
          ...(isAsync !== undefined && { async: true }),
          ...(isDefer !== undefined && { defer: true }),
          ...(crossorigin !== undefined && { crossOrigin: crossorigin || 'anonymous' }),
          ...(integrity && { integrity }),
          ...(referrerPolicy && { referrerPolicy }),
        };
        for (const [k, v] of Object.entries(rest)) {
          if (k.startsWith('data-')) props[k] = v;
        }
        if (src) {
          elements.push(<script key={key} {...props} />);
        } else if (inner.trim()) {
          elements.push(<script key={key} {...props} dangerouslySetInnerHTML={{ __html: inner }} />);
        }
      } else if (tag === 'meta' && position === 'head') {
        const props: Record<string, string> = {};
        for (const [k, v] of Object.entries(attribs)) {
          if (k === 'http-equiv') props.httpEquiv = v;
          else if (k === 'charset') props.charSet = v;
          else props[k] = v;
        }
        elements.push(<meta key={key} {...props} />);
      } else if (tag === 'link' && position === 'head') {
        const props: Record<string, string> = {};
        for (const [k, v] of Object.entries(attribs)) {
          if (k === 'crossorigin') props.crossOrigin = v || 'anonymous';
          else props[k] = v;
        }
        elements.push(<link key={key} {...props} />);
      } else if (tag === 'style') {
        const inner = $(el).html() || '';
        if (inner.trim()) {
          elements.push(<style key={key} dangerouslySetInnerHTML={{ __html: inner }} />);
        }
      } else if (tag === 'noscript' && position === 'footer') {
        const inner = $(el).html() || '';
        elements.push(<noscript key={key} dangerouslySetInnerHTML={{ __html: inner }} />);
      } else if (position === 'footer') {
        const outer = $.html(el);
        elements.push(<div key={key} dangerouslySetInnerHTML={{ __html: outer }} />);
      }
    });

  return <>{elements}</>;
}
