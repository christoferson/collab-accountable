import { useRef, useState } from 'react';
import { useSend, type Card, type Message, type Reply, type Request } from './api';

export interface Entry {
  from: 'you' | 'copilot';
  text: string;
  /** A confirmed change was made. */
  saved?: boolean;
  lookedUp?: string[];
}

/** What the panel shows, and the transcript the backend is sent. Held here only: a reload clears it (K4). */
export function useConversation() {
  const { mutateAsync } = useSend();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [transcript, setTranscript] = useState<Message[]>([]);
  const [card, setCard] = useState<Card | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(false);
  // Goes up on "New conversation", so an answer still on its way to the old one is dropped.
  const conversation = useRef(0);

  async function exchange(body: Partial<Request>, onFailure: () => void) {
    const mine = conversation.current;
    setWaiting(true);
    setError('');
    let reply: Reply;
    try {
      reply = await mutateAsync({ transcript, ...body });
    } catch (failure) {
      if (mine !== conversation.current) return;
      setError((failure as Error).message);
      setWaiting(false);
      onFailure();
      return;
    }
    if (mine !== conversation.current) return;
    setWaiting(false);
    setTranscript(reply.transcript);
    setCard(reply.card);
    const { answer, saved, looked_up: lookedUp } = reply;
    if (answer || saved) setEntries((shown) => [...shown, { from: 'copilot', text: answer ?? '', saved, lookedUp }]);
  }

  function send(text: string) {
    const message = text.trim();
    if (!message || waiting) return;
    const before = entries;
    const openCard = card;
    setEntries([...entries, { from: 'you', text: message }]);
    setDraft('');
    setCard(null);
    // What was typed comes back, so it can be sent again (K19).
    void exchange({ message }, () => {
      setEntries(before);
      setCard(openCard);
      setDraft(message);
    });
  }

  function decide(decision: 'confirm' | 'cancel') {
    if (waiting) return;
    void exchange({ decision }, () => {});
  }

  function clear() {
    conversation.current += 1;
    setEntries([]);
    setTranscript([]);
    setCard(null);
    setDraft('');
    setError('');
    setWaiting(false);
  }

  return { entries, card, draft, setDraft, error, waiting, send, decide, clear };
}
