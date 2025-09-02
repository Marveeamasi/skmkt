import { ReactNode } from 'react';

export function formattedText(text: string | undefined | null, accentColor: string = '#ffae00'): ReactNode {
  // Return default message if no text is provided
  if (!text || text.trim() === '') {
    return (
      <>
        <p className="font-semibold">Craft Your About Section</p>
        <p className="mt-2">Add a description to showcase your brand! Use these simple formatting options:</p>
        <ul className="list-disc list-inside text-left mt-2">
          <li><strong>Bold</strong>: Wrap text with **, e.g., **bold text**</li>
          <li><em>Italic</em>: Wrap text with *, e.g., *italic text*</li>
          <li><u>Underline</u>: Wrap text with _, e.g., _underline text_</li>
          <li><s>Strikethrough</s>: Wrap text with ~, e.g., ~strike text~</li>
          <li>Links: Add URLs, e.g., https://example.com</li>
          <li>Bullet lists: Start lines with -, e.g., - Item</li>
          <li>Numbered lists: Start lines with 1., 2., etc., e.g., 1. Step</li>
          <li>Alignment: Start with -center-, -left-, or -right- on a new line</li>
          <li>Indent: Use spaces or tabs before lines for nested content</li>
          <li>Headers: Use # for larger text, ## for 2x larger, ... , ... , ##### for largest, e.g., # Heading</li>
        </ul>
        <p className="mt-2">Example: -center-<br /># **Welcome** to our *brand*!<br />- Item 1<br />- Item 2</p>
      </>
    );
  }

  // Split text into lines to preserve indentation and process each line
  const lines = text.split('\n');
  let alignment: 'center' | 'left' | 'right' = 'left'; // Default to left
  const formattedLines: ReactNode[] = [];
  let isOrderedList = false;
  let currentList: ReactNode[] = [];

  // Regex patterns for formatting
  const boldRegex = /\*\*(.*?)\*\*/g;
  const italicRegex = /\*(.*?)\*/g;
  const underlineRegex = /_(.*?)_/g;
  const strikethroughRegex = /~(.*?)~/g;
  const linkRegex = /(https?:\/\/[^\s]+)/g;
  const headerRegex = /^(#{1,5})\s+(.+)$/; // Match #, ##, ###, ####, ##### followed by text

  const processText = (line: string, headerLevel: number = 0): { content: string; marginClass: string; headerClass: string } => {
    // Replace formatting patterns
    let formatted = line
      .replace(boldRegex, '<strong>$1</strong>')
      .replace(italicRegex, '<em>$1</em>')
      .replace(underlineRegex, '<u>$1</u>')
      .replace(strikethroughRegex, '<s>$1</s>')
      .replace(linkRegex, `<a href="$1" target="_blank" rel="noopener noreferrer" style="color: ${accentColor}">$1</a>`);

    // Preserve indentation by capturing leading spaces/tabs
    const indentMatch = line.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[0] : '';

    // Apply indentation using Tailwind's margin classes
    const indentLevel = indent.replace(/\t/g, '    ').length / 2; // Treat each 2 spaces or 1 tab as 1 indent level
    const marginClass = indentLevel > 0 ? `ml-${indentLevel * 2}` : '';

    // Apply header classes based on number of # symbols
    const headerClass = headerLevel === 1 ? 'text-xl' :
                        headerLevel === 2 ? 'text-2xl' :
                        headerLevel === 3 ? 'text-3xl' :
                        headerLevel === 4 ? 'text-4xl' :
                        headerLevel === 5 ? 'text-5xl' : '';

    return { content: formatted, marginClass, headerClass };
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    if (!line) {
      // Close any open list before adding an empty line
      if (currentList.length > 0) {
        formattedLines.push(
          isOrderedList ? (
            <ol key={`ol-${i}`} className={`list-decimal list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
              {currentList}
            </ol>
          ) : (
            <ul key={`ul-${i}`} className={`list-disc list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
              {currentList}
            </ul>
          )
        );
        currentList = [];
        isOrderedList = false;
      }
      formattedLines.push(<br key={`br-${i}`} />);
      continue;
    }

    // Check for alignment directives
    if (line.startsWith('-center-')) {
      alignment = 'center';
      continue;
    } else if (line.startsWith('-left-')) {
      alignment = 'left';
      continue;
    } else if (line.startsWith('-right-')) {
      alignment = 'right';
      continue;
    }

    // Check for header lines
    const headerMatch = line.match(headerRegex);
    if (headerMatch) {
      // Close any open list before processing a header
      if (currentList.length > 0) {
        formattedLines.push(
          isOrderedList ? (
            <ol key={`ol-${i}`} className={`list-decimal list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
              {currentList}
            </ol>
          ) : (
            <ul key={`ul-${i}`} className={`list-disc list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
              {currentList}
            </ul>
          )
        );
        currentList = [];
        isOrderedList = false;
      }
      const headerLevel = headerMatch[1].length; // Number of # symbols
      const { content, marginClass, headerClass } = processText(headerMatch[2], headerLevel);
      formattedLines.push(
        <h1 key={`h-${i}`} className={`${marginClass} ${headerClass} ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`} dangerouslySetInnerHTML={{ __html: content }} />
      );
      continue;
    }

    // Check for list items
    if (line.match(/^\d+\./)) {
      if (!isOrderedList && currentList.length > 0) {
        // Close previous unordered list
        formattedLines.push(
          <ul key={`ul-${i}`} className={`list-disc list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
            {currentList}
          </ul>
        );
        currentList = [];
      }
      isOrderedList = true;
      const { content, marginClass } = processText(line.replace(/^\d+\.\s*/, '')); // Remove number and dot
      currentList.push(
        <li key={`li-${i}`} className={marginClass} dangerouslySetInnerHTML={{ __html: content }} />
      );
    } else if (line.startsWith('-')) {
      if (isOrderedList && currentList.length > 0) {
        // Close previous ordered list
        formattedLines.push(
          <ol key={`ol-${i}`} className={`list-decimal list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
            {currentList}
          </ol>
        );
        currentList = [];
      }
      isOrderedList = false;
      const { content, marginClass } = processText(line.replace(/^-/, '')); // Remove bullet
      currentList.push(
        <li key={`li-${i}`} className={marginClass} dangerouslySetInnerHTML={{ __html: content }} />
      );
    } else {
      // Close any open list before processing a regular line
      if (currentList.length > 0) {
        formattedLines.push(
          isOrderedList ? (
            <ol key={`ol-${i}`} className={`list-decimal list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
              {currentList}
            </ol>
          ) : (
            <ul key={`ul-${i}`} className={`list-disc list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
              {currentList}
            </ul>
          )
        );
        currentList = [];
        isOrderedList = false;
      }
      const { content, marginClass } = processText(line);
      formattedLines.push(
        <p key={`p-${i}`} className={`${marginClass} ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`} dangerouslySetInnerHTML={{ __html: content }} />
      );
    }
  }

  // Close any remaining list
  if (currentList.length > 0) {
    formattedLines.push(
      isOrderedList ? (
        <ol key="ol-end" className={`list-decimal list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
          {currentList}
        </ol>
      ) : (
        <ul key="ul-end" className={`list-disc list-inside ${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
          {currentList}
        </ul>
      )
    );
  }

  return (
    <div className={`${alignment === 'center' ? 'text-center' : alignment === 'right' ? 'text-right' : 'text-left'}`}>
      {formattedLines}
    </div>
  );
}