import Markdown from 'react-markdown';

// Models write markdown. Only bold, italics, code and lists are shown as such. A link keeps its words and loses its
// address, an image is dropped, and raw HTML shows as text, so nothing in an answer can be clicked or loaded (K5).
const SHOWN = ['p', 'strong', 'em', 'code', 'ul', 'ol', 'li', 'br'];

export function Answer({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 break-words [&_code]:font-mono [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:whitespace-pre-line [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown allowedElements={SHOWN} unwrapDisallowed>
        {text}
      </Markdown>
    </div>
  );
}
