export interface DocumentInput {
  clientId: string | null;
  documentType: string;
  sourceFile: string;
  content: string;
}

export interface DocumentChunk {
  clientId: string | null;
  documentType: string;
  sourceFile: string;
  sectionHeading: string;
  chunkText: string;
}

const HEADING_REGEX = /^(#{1,3})\s+(.+)$/;

export function chunkDocument(input: DocumentInput): DocumentChunk[] {
  const lines = input.content.split('\n');
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let currentSection: { heading: string; lines: string[] } = { heading: '', lines: [] };

  for (const line of lines) {
    const match = line.match(HEADING_REGEX);
    if (match) {
      // Push previous section if it has content
      sections.push(currentSection);
      currentSection = { heading: match[2].trim(), lines: [] };
    } else {
      currentSection.lines.push(line);
    }
  }
  // Push final section
  sections.push(currentSection);

  return sections
    .map((section) => {
      const text = section.lines.join('\n').trim();
      return {
        clientId: input.clientId,
        documentType: input.documentType,
        sourceFile: input.sourceFile,
        sectionHeading: section.heading,
        chunkText: text,
      };
    })
    .filter((chunk) => chunk.chunkText.length > 0);
}
