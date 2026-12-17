import { useState } from "react";
import { Copy, RefreshCw, Send, Sparkles } from "lucide-react";
import type { ChatMessage } from "../../types/studio.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface CreativeAssistantWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function CreativeAssistantWorkspace({ onSuccess, onNotify }: CreativeAssistantWorkspaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-1",
      sender: "assistant",
      text: "Greetings, creator. I am your Hollywood Art Director and Prompt Architect. How can we optimize your lighting, camera composition, or prompt structure today?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      palette: ["#38BDF8", "#818CF8", "#A855F7", "#F8FAFC"],
      suggestedPrompts: [
        "How do I achieve hyper-realistic skin textures in Midjourney?",
        "Recommend a cyberpunk color palette for a neon city scene",
      ],
    },
  ]);
  const [inputVal, setInputVal] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputVal).trim();
    if (!text || isSending) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputVal("");
    setIsSending(true);

    try {
      const sessionId = getOrCreateGuestSessionId();
      const historyPayload = messages.map((m) => ({ sender: m.sender, text: m.text }));

      const res = await fetch("/api/tools/creative-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Assistant response failed.");
      }

      const assistantMsg: ChatMessage = {
        id: `ast_${Date.now()}`,
        sender: "assistant",
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        palette: data.palette,
        suggestedPrompts: data.suggestedPrompts,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Assistant error.";
      onNotify({ type: "error", title: "Assistant Error", description: msg });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Sidebar Info */}
      <div className="lg:col-span-4 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-300">
            <Sparkles className="h-6 w-6 text-sky-300" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-100">AI Creative Director</h3>
            <p className="text-xs text-slate-400">Expert Visual & Prompt Advisory</p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          Ask questions about aspect ratios, lighting physics, camera focal lengths, or prompt engineering tokens. The Director provides immediate professional feedback.
        </p>

        <div className="mt-2 rounded-xl border border-white/10 bg-[#05060b] p-3 text-xs">
          <span className="text-sky-300 font-semibold block mb-1">Quick Starters:</span>
          <div className="flex flex-col gap-2">
            {[
              "How to write negative prompts for Flux?",
              "Best lighting setup for luxury product macro",
            ].map((starter, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => void handleSend(starter)}
                className="text-left text-slate-300 hover:text-white transition-colors text-[11px] truncate"
              >
                · {starter}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Window */}
      <div className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)] h-[540px]">
        {/* Messages Scroll Area */}
        <div className="custom-scrollbar flex-1 overflow-y-auto pr-2 flex flex-col gap-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col max-w-[85%] ${
                m.sender === "user" ? "ml-auto items-end" : "mr-auto items-start"
              }`}
            >
              <div
                className={`rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  m.sender === "user"
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-br-sm"
                    : "border border-white/10 bg-[#05060b] text-slate-200 rounded-bl-sm"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>

              {m.palette && m.palette.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] text-slate-400">Palette:</span>
                  <div className="flex items-center gap-1">
                    {m.palette.map((col, idx) => (
                      <span
                        key={idx}
                        className="h-3 w-3 rounded-full border border-white/20"
                        style={{ backgroundColor: col }}
                        title={col}
                      />
                    ))}
                  </div>
                </div>
              )}

              {m.suggestedPrompts && m.suggestedPrompts.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {m.suggestedPrompts.map((sp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleSend(sp)}
                      className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 transition-colors"
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              )}

              <span className="mt-1 text-[10px] text-slate-500 tabular-nums">{m.timestamp}</span>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-sky-300" />
              <span>Art Director is thinking...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="mt-4 border-t border-white/10 pt-4 flex items-center gap-3">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Ask your Creative Director anything about prompts or lighting..."
            className="flex-1 rounded-xl border border-white/10 bg-[#05060b] px-4 py-3 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
          <button
            type="button"
            disabled={isSending || !inputVal.trim()}
            onClick={() => void handleSend()}
            className="btn-luxury-hover inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-white shadow-md hover:from-violet-500 hover:to-sky-500 disabled:opacity-50 shrink-0"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
