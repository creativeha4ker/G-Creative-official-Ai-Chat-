import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  MessageSquare,
  MessageSquarePlus,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatSession } from '../engine/types';
import { exportChatAsMarkdown, triggerFileDownload } from '../services/storageService';

interface HistoryViewProps {
  chats: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onRenameChat: (chatId: string, newTitle: string) => void;
  onDeleteChat: (chatId: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onRenameChat,
  onDeleteChat,
}) => {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chats, query]);

  const startRename = (chat: ChatSession) => {
    setEditingId(chat.id);
    setDraftTitle(chat.title);
    setConfirmDeleteId(null);
  };

  const commitRename = (chatId: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(chatId, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Chat History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            All conversations are stored locally on your device. Rename, export, or delete any session.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search local conversations by title or message..."
          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none dark:border-white/10 dark:bg-[#0F1C33] dark:text-white"
        />
      </div>

      {filteredChats.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-[#0F1C33]">
          <MessageSquare className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
            {query ? 'No matching conversations' : 'No saved conversations yet'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {query
              ? 'Try another keyword or clear your search filter.'
              : 'Start a new conversation to chat offline with your loaded GGUF model.'}
          </p>
          {!query && (
            <button
              type="button"
              onClick={onNewChat}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#081120] transition-colors hover:bg-[#E5C158]"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>Start First Chat</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0F1C33]">
          {filteredChats.map((chat) => {
            const isEditing = editingId === chat.id;
            const isConfirmDelete = confirmDeleteId === chat.id;
            const lastMessage = chat.messages[chat.messages.length - 1];

            return (
              <div
                key={chat.id}
                className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
                  chat.id === activeChatId
                    ? 'bg-slate-50 dark:bg-white/[0.04]'
                    : 'hover:bg-slate-50/70 dark:hover:bg-white/[0.02]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(chat.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        className="min-h-[40px] flex-1 rounded-lg border border-[#D4AF37] bg-white px-3 text-sm text-slate-900 focus:outline-none dark:bg-[#081120] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(chat.id)}
                        aria-label="Save title"
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37] text-[#081120]"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel rename"
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectChat(chat.id)}
                      className="block w-full text-left"
                    >
                      <h3 className="truncate font-display text-base font-semibold text-slate-900 hover:text-[#B8860B] dark:text-white dark:hover:text-[#D4AF37]">
                        {chat.title}
                      </h3>
                      <p className="mt-1 truncate text-sm text-slate-600 dark:text-slate-400">
                        {lastMessage ? lastMessage.content : 'Empty conversation'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        <span>{chat.messages.length} messages</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(chat.updatedAt).toLocaleString()}</span>
                        {chat.modelName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{chat.modelName}</span>
                          </>
                        )}
                      </div>
                    </button>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startRename(chat)}
                    title="Rename chat"
                    aria-label="Rename chat"
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerFileDownload(
                        `${chat.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase() || 'chat'}.md`,
                        exportChatAsMarkdown(chat)
                      )
                    }
                    title="Export chat as Markdown"
                    aria-label="Export chat"
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Download className="h-4 w-4" />
                  </button>

                  {isConfirmDelete ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteChat(chat.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs font-medium text-slate-600 dark:border-white/15 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(chat.id)}
                      title="Delete chat"
                      aria-label="Delete chat"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
