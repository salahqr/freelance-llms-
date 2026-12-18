import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, SendHorizontal, MoreHorizontal, Pencil, Trash2, MessageSquare, Lightbulb, PanelLeft, BookOpen, RotateCcw } from 'lucide-react';
import { useAsync, useDocumentTitle, useToast } from '../../hooks';
import { Button, Dropdown, Modal, ConfirmDialog, Input, RichText, Skeleton, EmptyState, Alert } from '../../components/common';
import { timeAgo } from '../../utils/format';
import { aiService } from '../../services/student/aiService';

const SUGGESTED = [
  'How do I handle a client who keeps changing the scope?',
  'Help me structure a proposal for a website redesign',
  'How can I raise my rates with existing clients?',
  'I am going to miss a deadline. How do I tell my client?',
];

export default function AiAssistant() {
  useDocumentTitle('AI Assistant');
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const activeId = Number(params.get('c')) || null;
  const { data: conversations, setData: setConversations, loading: listLoading, reload: reloadList } = useAsync(() => aiService.getConversations(), []);
  const [conversation, setConversation] = useState(null);
  const [convLoading, setConvLoading] = useState(false);
  const [text, setText] = useState(() => params.get('ask') || '');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const bodyRef = useRef(null);
  const tempId = useRef(0);

  useEffect(() => {
    Promise.resolve().then(() => {
      if (!activeId) { setConversation(null); return; }
      setConvLoading(true);
      setFailed(null);
      aiService.getConversation(activeId).then(setConversation).catch((e) => { toast.error(e); setParams({}); }).finally(() => setConvLoading(false));
    });
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (params.get('ask')) setParams({}, { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' }); }, [conversation?.messages?.length, sending]);

  const select = (id) => { setParams(id ? { c: id } : {}); setSideOpen(false); };

  const send = async (messageText = text) => {
    const message = messageText.trim();
    if (!message || sending) return;
    setFailed(null);
    setSending(true);
    let conv = conversation;
    try {
      if (!conv) {
        conv = await aiService.createConversation({});
        conv = { ...conv, messages: [] };
        setConversations((list) => [conv, ...(list || [])]);
        setParams({ c: conv.id });
      }
      tempId.current += 1;
      const optimistic = { id: `tmp-${tempId.current}`, sender: 'user', message, created_at: new Date().toISOString() };
      setConversation({ ...conv, messages: [...conv.messages, optimistic] });
      setText('');
      const res = await aiService.sendMessage(conv.id, message);
      setConversation((c) => ({ ...c, title: res.conversation.title, messages: [...c.messages.filter((m) => m.id !== optimistic.id), res.user_message, res.assistant_message] }));
      setConversations((list) => [res.conversation, ...(list || []).filter((c) => c.id !== conv.id)]);
    } catch (e) {
      setFailed({ message, error: e.message });
      setConversation((c) => (c ? { ...c, messages: c.messages.filter((m) => !String(m.id).startsWith('tmp-')) } : c));
    } finally { setSending(false); }
  };

  const rename = async () => {
    if (!renaming.title.trim()) return;
    try {
      const updated = await aiService.renameConversation(renaming.id, renaming.title);
      setConversations((list) => list.map((c) => (c.id === updated.id ? { ...c, title: updated.title } : c)));
      if (conversation?.id === updated.id) setConversation({ ...conversation, title: updated.title });
      toast.success('Conversation renamed.');
      setRenaming(null);
    } catch (e) { toast.error(e); }
  };

  const remove = async () => {
    try {
      await aiService.deleteConversation(deleting.id);
      setConversations((list) => list.filter((c) => c.id !== deleting.id));
      if (activeId === deleting.id) select(null);
      toast.success('Conversation deleted.');
      setDeleting(null);
    } catch (e) { toast.error(e); }
  };

  const messages = conversation?.messages || [];

  return (
    <div className="chat-layout">
      <aside className={`chat-side ${sideOpen ? 'open' : ''}`} aria-label="Conversation history">
        <div style={{ padding: 12 }} className="row">
          <Button block icon={Plus} onClick={() => select(null)}>New Chat</Button>
          <Button variant="secondary" className="chat-mobile-toggle" icon={PanelLeft} aria-label="Close history" onClick={() => setSideOpen(false)} />
        </div>
        <div className="side-label">History</div>
        <div className="chat-side-list">
          {listLoading ? <div className="stack-sm">{[1, 2, 3].map((i) => <Skeleton key={i} height={38} />)}</div> : !conversations?.length ? <p className="xs muted" style={{ padding: 12 }}>No conversations yet.</p> : conversations.map((c) => (
            <div key={c.id} className={`conv-item ${c.id === activeId ? 'active' : ''}`} onClick={() => select(c.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && select(c.id)}>
              <MessageSquare size={15} style={{ flexShrink: 0 }} />
              <div className="flex-1"><div className="truncate">{c.title}</div><div className="xs muted" style={{ fontWeight: 400 }}>{timeAgo(c.updated_at)}</div></div>
              <span onClick={(e) => e.stopPropagation()}>
                <Dropdown label="Conversation actions" trigger={<button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Conversation actions"><MoreHorizontal size={15} /></button>}
                  items={[{ label: 'Rename', icon: Pencil, onClick: () => setRenaming({ id: c.id, title: c.title }) }, { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(c) }]} />
              </span>
            </div>
          ))}
        </div>
      </aside>

      <section className="chat-main">
        <div className="chat-head">
          <Button variant="secondary" size="sm" className="chat-mobile-toggle" icon={PanelLeft} aria-label="Show history" onClick={() => setSideOpen(true)} />
          <span className="ai-orb sm"><Lightbulb size={15} /></span>
          <div className="flex-1"><div className="strong truncate">{conversation?.title || 'AI Freelance Advisor'}</div>{conversation?.lesson && <div className="xs muted row" style={{ gap: 4 }}><BookOpen size={12} />{conversation.lesson.title}</div>}</div>
        </div>

        <div className="chat-body" ref={bodyRef} aria-live="polite">
          {convLoading ? <div className="stack"><Skeleton height={60} width="60%" /><Skeleton height={140} width="80%" /></div> : !messages.length && !sending ? (
            <div className="chat-welcome">
              <span className="ai-orb"><Lightbulb size={30} /></span>
              <h2 style={{ fontSize: '1.4rem' }}>How can I help with your freelancing today?</h2>
              <p className="muted mb-0">Ask about difficult clients, pricing, negotiation, proposals, deadlines, scope changes or your portfolio.</p>
              <div className="suggestions">{SUGGESTED.map((s) => <button key={s} type="button" className="prompt-chip" onClick={() => send(s)}>{s}</button>)}</div>
            </div>
          ) : messages.map((m) => (
            <div key={m.id} className={`bubble ${m.sender}`}>{m.sender === 'assistant' ? <RichText text={m.message} /> : m.message}</div>
          ))}
          {sending && <div className="bubble assistant typing" aria-label="Advisor is typing"><span /><span /><span /></div>}
          {failed && <Alert tone="danger">{failed.error} <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => send(failed.message)} className="mt-2">Retry</Button></Alert>}
        </div>

        <div className="chat-input">
          <form onSubmit={(e) => { e.preventDefault(); send(); }}>
            <textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask the Freelance Advisor…" aria-label="Message"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} maxLength={4000} />
            <Button type="submit" icon={SendHorizontal} disabled={!text.trim() || sending} aria-label="Send message" />
          </form>
          <div className="xs muted mt-2" style={{ textAlign: 'center' }}>AI answers can be wrong. Check legal or tax questions with a professional.</div>
        </div>
      </section>

      <Modal open={Boolean(renaming)} onClose={() => setRenaming(null)} title="Rename conversation" footer={<><Button variant="secondary" onClick={() => setRenaming(null)}>Cancel</Button><Button onClick={rename} disabled={!renaming?.title.trim()}>Save</Button></>}>
        {renaming && <Input label="Title" value={renaming.title} maxLength={255} onChange={(e) => setRenaming({ ...renaming, title: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && rename()} autoFocus />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} danger confirmLabel="Delete" title="Delete conversation?" message={`"${deleting?.title}" and all its messages will be permanently deleted.`} />
      {!listLoading && !conversations && <EmptyState title="Could not load conversations" action={<Button onClick={reloadList}>Retry</Button>} />}
    </div>
  );
}
