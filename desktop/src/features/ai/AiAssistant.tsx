import { useId, useRef, useState } from 'react';
import { Alert, Button, Input, Space } from 'antd';
import { errorMessage, request } from '../../lib/api';

type Turn = { role: 'user' | 'assistant'; content: string };
type Explanation = { kind: 'practice' | 'battle'; id: string; index?: number; roundId?: string };

export function AiAssistant({ explanation }: { explanation?: Explanation }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inputId = useId();
  const titleId = useId();
  const pending = useRef(false);
  const [messages, setMessages] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function ask(explain = false) {
    const question = text.trim();
    if (pending.current || (!explain && !question)) {
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    const userMessage: Turn = { role: 'user', content: question };
    const next = [...messages, userMessage].slice(-12);
    try {
      const result = await request<{ text: string }>(
        explain ? 'aiExplain' : 'aiChat',
        explain
          ? {
              kind: explanation?.kind,
              resourceId: explanation?.id,
              index: explanation?.index ?? 0,
              roundId: explanation?.roundId,
            }
          : { messages: next },
      );
      if (explain) {
        setMessages([{ role: 'assistant', content: result.text }]);
      } else {
        setMessages([...next, { role: 'assistant', content: result.text }]);
        setText('');
      }
    } catch (exception) {
      setError(errorMessage(exception));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        onClick={() => {
          setMessages([]);
          setError('');
          dialog.current?.showModal();
          if (explanation) {
            void ask(true);
          }
        }}
      >
        {explanation ? 'AI giải thích' : 'Trợ lý AI'}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        style={{ width: 'min(680px, 90vw)', maxHeight: '85vh', padding: 24, borderRadius: 12 }}
      >
        <h2 id={titleId}>{explanation ? 'Giải thích đáp án' : 'Trợ lý học tập'}</h2>
        <p>
          Nội dung bạn gửi được xử lý bởi Groq. AI có thể trả lời chưa chính xác; hãy đối chiếu với
          bài học.
        </p>
        {error && (
          <div role="alert">
            <Alert type="error" message={error} />
          </div>
        )}
        <div
          aria-busy={busy}
          style={{ maxHeight: '42vh', overflowY: 'auto', whiteSpace: 'pre-wrap' }}
        >
          {messages.map((message, index) => (
            <p key={index}>
              <strong>{message.role === 'user' ? 'Bạn' : 'Trợ lý'}: </strong>
              {message.content}
            </p>
          ))}
        </div>
        {!explanation && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void ask();
            }}
          >
            <label htmlFor={inputId}>Câu hỏi học tập</label>
            <Input.TextArea
              id={inputId}
              value={text}
              maxLength={3000}
              rows={3}
              disabled={busy}
              onChange={(event) => setText(event.target.value)}
            />
            <Button htmlType="submit" loading={busy} disabled={!text.trim()}>
              Gửi câu hỏi
            </Button>
          </form>
        )}
        <Space style={{ marginTop: 16 }}>
          {explanation && (
            <Button loading={busy} onClick={() => void ask(true)}>
              Thử lại
            </Button>
          )}
          <Button disabled={busy} onClick={() => setMessages([])}>
            Xóa hội thoại
          </Button>
          <Button onClick={() => dialog.current?.close()}>Đóng</Button>
        </Space>
      </dialog>
    </>
  );
}
