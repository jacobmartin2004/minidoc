export type RichTextContent = Record<string, unknown>;

export function defaultDocumentContent(): RichTextContent {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
      },
    ],
  };
}

export function plainTextToTiptap(text: string): RichTextContent {
  const lines = text.replace(/\r\n/g, "\n").split("\n");

  return {
    type: "doc",
    content: lines.length
      ? lines.map((line) => ({
          type: "paragraph",
          ...(line
            ? {
                content: [
                  {
                    type: "text",
                    text: line,
                  },
                ],
              }
            : {}),
        }))
      : defaultDocumentContent().content,
  };
}

export function normalizeStoredContent(value: unknown): RichTextContent {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as RichTextContent;
    } catch {
      return plainTextToTiptap(value);
    }
  }

  if (value && typeof value === "object") {
    return value as RichTextContent;
  }

  return defaultDocumentContent();
}
