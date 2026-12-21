export function JsonLd({
  data,
}: {
  data?: Array<Record<string, unknown>> | Record<string, unknown> | null;
}) {
  if (!data) return null;
  const items = Array.isArray(data) ? data : [data];
  const valid = items.filter((item) => item && !('_parseError' in item));
  if (valid.length === 0) return null;

  return (
    <>
      {valid.map((item, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(item).replace(/</g, '\\u003c'),
          }}
        />
      ))}
    </>
  );
}
