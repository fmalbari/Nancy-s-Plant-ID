import React from 'react';

interface MarkdownContentProps {
  content: string;
}

// NOTE: This is a simplified component for rendering the API's markdown-like output.
// It handles common cases like bolding and list items but is not a full markdown parser.
export const MarkdownContent: React.FC<MarkdownContentProps> = ({ content }) => {
  const lines = content.split('\n');

  return (
    <div className="space-y-2 text-gray-300">
      {lines.map((line, index) => {
        if (line.trim() === '') {
          return <div key={index} className="h-2" />; // Represents a paragraph break
        }

        // Handle headings like **Common Name(s):**
        if (line.startsWith('**') && line.includes(':**')) {
          const parts = line.split(':**');
          const heading = parts[0].replace(/\*\*/g, '');
          const text = parts.slice(1).join(':**').trim();
          return (
            <div key={index} className="mt-4 first:mt-0">
              <h3 className="text-lg font-semibold text-green-300">{heading}:</h3>
              {text && <p className="ml-2">{text}</p>}
            </div>
          );
        }

        // Handle list items like - **Sunlight:** Full sun
        if (line.trim().startsWith('- **')) {
           const parts = line.trim().substring(2).split(':**');
           const heading = parts[0].replace(/\*\*/g, '');
           const text = parts.slice(1).join(':**').trim();
          return (
            <div key={index} className="ml-6 flex">
              <span className="mr-2 text-green-400 font-bold">&bull;</span>
              <div>
                <span className="font-semibold text-gray-200">{heading}:</span>
                <span className="ml-2">{text}</span>
              </div>
            </div>
          );
        }
        
        // Handle simple paragraphs
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
};
