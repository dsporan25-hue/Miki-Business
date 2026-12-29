import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ModalSheet } from './ModalSheet';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'নিশ্চিত করুন',
  cancelLabel = 'বাতিল',
  destructive = true,
}) => {
  return (
    <ModalSheet open={open} onClose={onClose} title={title} maxWidthClass="max-w-sm">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          {destructive && (
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
          )}
          <p className="text-sm text-[#35463E] dark:text-[#B8C9C0] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#283C34] text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25] transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors whitespace-nowrap ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#0D6B4E] hover:bg-[#0A573F]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
