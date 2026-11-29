import React from 'react';
import { useTixChain } from '../context/TixChainContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useTixChain();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'warning'
            ? 'info'
            : toast.tone === 'info'
            ? 'verified_user'
            : 'check_circle';
        const iconColor =
          toast.tone === 'warning'
            ? 'text-[#ffb95f]'
            : toast.tone === 'info'
            ? 'text-[#c3c0ff]'
            : 'text-[#6ffbbe]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#2f3130] text-[#f1f1ef] px-4 py-3.5 rounded-2xl shadow-2xl flex items-start gap-3 border border-white/10"
          >
            <span
              className={`material-symbols-outlined material-symbols-filled text-[22px] shrink-0 mt-0.5 ${iconColor}`}
            >
              {icon}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold leading-tight">{toast.title}</p>
              <p className="text-[12px] text-[#dadad8] mt-0.5 leading-snug">
                {toast.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#dadad8] hover:text-white p-0.5 rounded-md transition-colors"
              aria-label="Dismiss notification"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
