import { useEffect, useId, useRef, useState } from 'react';
import { Alert, Button, Input, Space } from 'antd';
import { CloseOutlined, DeleteOutlined, RobotOutlined, SendOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { errorMessage, request } from '../../lib/api';
import './ai.css';

type Turn = { role: 'user' | 'assistant'; content: string };
type Explanation = {
  kind: 'practice' | 'battle' | 'battle-review';
  id: string;
  index?: number;
  roundId?: string;
};

function prepareMarkdown(content: string) {
  return content
    .split('\n')
    .map((line) => {
      let lineBreak = '\n';
      if (line.trimStart().startsWith('|')) {
        lineBreak = ' · ';
      }
      return line.replace(/<br\s*\/?\s*>/gi, lineBreak);
    })
    .join('\n');
}

export function AiAssistant({ explanation }: { explanation?: Explanation }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inputId = useId();
  const titleId = useId();
  const pending = useRef(false);
  const history = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (history.current) {
      history.current.scrollTop = history.current.scrollHeight;
    }
  }, [messages, busy]);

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
    if (!explain) {
      setMessages(next);
    }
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
      if (!explain) {
        setMessages(messages);
      }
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
        icon={<RobotOutlined />}
        disabled={busy}
        onClick={() => {
          setError('');
          dialog.current?.showModal();
          if (explanation) {
            setMessages([]);
            void ask(true);
          }
        }}
      >
        {buttonLabel}
      </Button>
      <dialog ref={dialog} aria-labelledby={titleId} className="ai-dialog">
        <div className="ai-header">
          <div className="ai-brand">
            <span className="ai-brand-icon">
              <RobotOutlined />
            </span>
            <div>
              <span className="ai-eyebrow">CHISIKIROOM · AI</span>
              <h1 id={titleId}>{dialogTitle}</h1>
            </div>
          </div>
          <Button
            type="text"
            aria-label="Đóng trợ lý"
            icon={<CloseOutlined />}
            onClick={() => dialog.current?.close()}
          />
        </div>
        <div className="ai-notice">
          Hỏi bài, tìm hiểu ứng dụng hoặc ôn lại kiến thức. Nội dung gửi đến Groq; hãy đối chiếu câu
          trả lời với bài học.
        </div>
        {error && (
          <div role="alert" className="ai-error">
            <Alert type="error" message={error} />
          </div>
        )}
        <div aria-busy={busy} ref={history} className="ai-history">
          {messages.length === 0 && !busy && (
            <div className="ai-empty">
              <RobotOutlined />
              <h2>Bạn muốn tìm hiểu điều gì?</h2>
              <p>Tôi có thể giải thích kiến thức, ngữ pháp và cách sử dụng ChisikiRoom.</p>
              {!explanation && (
                <div className="ai-suggestions">
                  {[
                    'Ôn tập ngữ pháp tiếng Nhật N5',
                    'Hướng dẫn tham gia Battle',
                    'Điểm Battle và rating khác nhau thế nào?',
                  ].map((suggestion) => (
                    <Button key={suggestion} onClick={() => setText(suggestion)}>
                      {suggestion}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}
          {messages.map((message, index) => (
            <article key={index} className={`ai-message ai-message-${message.role}`}>
              <div className="ai-message-label">
                {message.role === 'user' ? 'Bạn' : 'Trợ lý ChisikiRoom'}
              </div>
              <div className="ai-markdown">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  skipHtml
                  disallowedElements={['img']}
                  components={{
                    a: ({ children }) => <span>{children}</span>,
                    table: ({ children }) => (
                      <div className="ai-table-scroll" tabIndex={0}>
                        <table>{children}</table>
                      </div>
                    ),
                  }}
                >
                  {prepareMarkdown(message.content)}
                </ReactMarkdown>
              </div>
            </article>
          ))}
          {busy && (
            <div className="ai-thinking">
              <span />
              Trợ lý đang soạn câu trả lời…
            </div>
          )}
        </div>
        {!explanation && (
          <form
            className="ai-composer"
            onSubmit={(event) => {
              event.preventDefault();
              void ask();
            }}
          >
            <label htmlFor={inputId}>Câu hỏi học tập</label>
            <Input.TextArea
              id={inputId}
              autoFocus
              value={text}
              maxLength={3000}
              autoSize={{ minRows: 2, maxRows: 5 }}
              disabled={busy}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (
                  (event.ctrlKey || event.metaKey) &&
                  event.key === 'Enter' &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void ask();
                }
              }}
            />
            <div className="ai-composer-actions">
              <small>Ctrl + Enter để gửi · Tối đa 3.000 ký tự</small>
              <Button
                type="primary"
                icon={<SendOutlined />}
                htmlType="submit"
                loading={busy}
                disabled={!text.trim()}
              >
                Gửi câu hỏi
              </Button>
            </div>
          </form>
        )}
        <Space className="ai-footer">
          {explanation && (
            <Button loading={busy} onClick={() => void ask(true)}>
              Thử lại
            </Button>
          )}
          <Button
            type="text"
            icon={<DeleteOutlined />}
            disabled={busy || messages.length === 0}
            onClick={() => setMessages([])}
          >
            Xóa hội thoại
          </Button>
          <Button onClick={() => dialog.current?.close()}>Đóng</Button>
        </Space>
      </dialog>
    </>
  );
}
