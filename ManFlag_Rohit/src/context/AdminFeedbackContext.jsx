import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { Button, Modal } from "../components/Admin/ui";

const FeedbackContext = createContext(null);

/** One place for "it worked", "it failed" and "are you sure?" across the admin. */
export function AdminFeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (text, { tone = "success", action, duration = tone === "error" ? 7000 : 3500 } = {}) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, text, tone, action }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const confirm = useCallback(
    (options) => new Promise((resolve) => setQuestion({ ...options, resolve })),
    []
  );

  const answer = (value) => {
    question.resolve(value);
    setQuestion(null);
  };

  const value = useMemo(
    () => ({ notify, confirm, fail: (text) => notify(text, { tone: "error" }) }),
    [notify, confirm]
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div
        role="status"
        aria-live="polite"
        className="fixed z-[130] inset-x-4 bottom-24 lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 space-y-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl ${
              t.tone === "error"
                ? "bg-[#2a0d0d] border-red-500/50 text-red-100"
                : "bg-[#0d2418] border-emerald-500/50 text-emerald-50"
            }`}
          >
            {t.tone === "error" ? (
              <AlertCircle size={18} className="shrink-0 text-red-400" />
            ) : (
              <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
            )}
            <span className="flex-1">{t.text}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action.onClick();
                  dismiss(t.id);
                }}
                className="font-bold underline underline-offset-4 cursor-pointer"
              >
                {t.action.label}
              </button>
            )}
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="opacity-60 hover:opacity-100 cursor-pointer">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {question && (
        <Modal
          title={question.title}
          onClose={() => answer(false)}
          size="sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => answer(false)}>
                {question.cancelLabel || "Go back"}
              </Button>
              <Button variant={question.danger ? "danger" : "primary"} onClick={() => answer(true)}>
                {question.confirmLabel || "Yes"}
              </Button>
            </>
          }
        >
          <p className="text-sm text-white/75 leading-relaxed">{question.text}</p>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used within AdminFeedbackProvider");
  return ctx;
};
