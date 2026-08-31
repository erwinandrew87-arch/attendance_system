import { useState } from "react";
import { Copy, MessageCircle, Send } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";

interface TaskConversationPanelProps {
  taskId: number;
  className?: string;
}

function formatMessageDate(value: unknown) {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
}

export function TaskConversationPanel({ taskId, className = "" }: TaskConversationPanelProps) {
  const { user } = useAuth();
  const [draft, setDraft] = useState("");
  const messagesQuery = trpc.tasks.listChatMessages.useQuery(
    { taskId },
    { refetchInterval: 4000, retry: false },
  );
  const utils = trpc.useUtils();
  const sendMutation = trpc.tasks.sendChatMessage.useMutation({
    onSuccess: async () => {
      setDraft("");
      await utils.tasks.listChatMessages.invalidate({ taskId });
    },
  });
  const messages = messagesQuery.data ?? [];

  const send = () => {
    const message = draft.trim();
    if (!message || sendMutation.isPending) return;
    sendMutation.mutate({ taskId, message });
  };

  return (
    <div className={`rounded-xl border border-sky-200/80 bg-sky-50/45 p-3 ${className}`}>
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-sky-700" />
        <div>
          <p className="text-xs font-semibold text-slate-900">Dokumentasi & komunikasi</p>
          <p className="text-[11px] text-slate-500">Catatan admin dan balasan staff tersimpan dalam satu riwayat tugas.</p>
        </div>
      </div>

      <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
        {messagesQuery.isLoading ? (
          <p className="rounded-lg bg-white/80 p-3 text-[11px] text-slate-500">Memuat percakapan...</p>
        ) : messages.length === 0 ? (
          <p className="rounded-lg border border-dashed border-sky-200 bg-white/70 p-3 text-[11px] text-slate-500">Belum ada catatan. Tambahkan informasi agar tindak lanjut mudah dilacak.</p>
        ) : messages.map((message) => {
          const isMine = String(message.senderId) === String(user?.id);
          return (
            <div key={message.id} className={`rounded-lg border p-2.5 text-xs ${isMine ? "ml-5 border-sky-200 bg-white" : "mr-5 border-slate-200 bg-white/80"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">{message.senderName || "User"}</span>
                <span className="text-[10px] text-slate-400">{formatMessageDate(message.createdAt)}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap leading-5 text-slate-600">{message.message}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.preventDefault();
              send();
            }
          }}
          placeholder="Tulis catatan atau balasan..."
          className="min-h-16 flex-1 resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-sky-300"
          maxLength={5000}
        />
        <Button type="button" size="sm" onClick={send} disabled={!draft.trim() || sendMutation.isPending} className="bg-sky-700 text-white hover:bg-sky-800">
          <Send className="mr-1.5 h-3.5 w-3.5" />
          Kirim
        </Button>
      </div>
      {sendMutation.error && <p className="mt-2 text-[11px] text-rose-700">{sendMutation.error.message}</p>}
      <p className="mt-2 text-[10px] text-slate-400">Tip: gunakan Ctrl+Enter untuk mengirim.</p>
    </div>
  );
}

export function CopyableEvidenceLink({ value, compact = false }: { value: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={`flex min-w-0 items-center gap-2 ${compact ? "" : "rounded-lg border border-amber-200 bg-amber-50 p-2"}`}>
      <code className="min-w-0 flex-1 truncate text-[10px] text-slate-600" title={value}>{value}</code>
      <Button type="button" size="sm" variant="outline" className="h-7 shrink-0 bg-white text-[10px]" onClick={copy}>
        <Copy className="mr-1 h-3 w-3" />
        {copied ? "Tersalin" : "Salin"}
      </Button>
    </div>
  );
}
