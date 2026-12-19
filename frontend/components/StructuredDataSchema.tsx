/**
 * Structured Data Schema Component
 * Renders JSON-LD structured data in the page head
 */

interface StructuredDataProps {
  data: Record<string, any>;
}

export default function StructuredDataSchema({ data }: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data),
      }}
    />
  );
}
