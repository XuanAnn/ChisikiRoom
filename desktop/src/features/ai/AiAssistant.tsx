import { useId, useRef, useState } from 'react';
import { Alert, Button, Input, Space } from 'antd';
import { errorMessage, request } from '../../lib/api';

type Turn = { role: 'user' | 'assistant'; content: string };
type Explanation = {
  kind: 'practice' | 'battle' | 'battle-review';
  id: string;
  index?: number;
  roundId?: string;
};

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
      let action = 'aiChat';
      let payload: object = { messages: next };
      if (explain && explanation) {
        action = 'aiExplain';
        payload = {
          kind: explanation.kind,
          resourceId: explanation.id,
          index: explanation.index ?? 0,
          roundId: explanation.roundId,
        };
        if (explanation.kind === 'battle-review') {
          action = 'aiBattleReview';
          payload = { resourceId: explanation.id };
        }
      }
      const result = await request<{ text: string }>(action, payload);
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

  let buttonLabel = 'Trợ lý AI';
  let dialogTitle = 'Trợ lý học tập';
  if (explanation) {
    buttonLabel = 'AI giải thích';
    dialogTitle = 'Giải thích đáp án';
  }
  if (explanation?.kind === 'battle-review') {
    buttonLabel = 'AI đánh giá trận đấu';
    dialogTitle = 'Đánh giá đáp án sau Battle';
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
        {buttonLabel}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        style={{ width: 'min(680px, 90vw)', maxHeight: '85vh', padding: 24, borderRadius: 12 }}
      >
        <h2 id={titleId}>{dialogTitle}</h2>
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
