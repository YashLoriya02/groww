"use client";

import { Trash2 } from "lucide-react";

type Props = {
    open: boolean;
    title?: string;
    message?: string;
    confirmText?: string;
    dangerText?: string;
    loading?: boolean;
    onClose: () => void;
    onConfirm: () => void;
};

export default function DeleteWidgetModal({
    open,
    title = "Delete Widget?",
    message = "This action cannot be undone.",
    confirmText = "Cancel",
    dangerText = "Delete",
    loading = false,
    onClose,
    onConfirm,
}: Props) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-80 flex items-center justify-center p-4 backdrop-blur-[2px]">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/70" onClick={onClose} />

            <div className="relative w-full max-w-xl overflow-hidden rounded-2xl py-4 border border-white/20 bg-[#161722]">
                <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-500/15">
                        <Trash2 className="h-5 w-5 text-rose-300" />
                    </div>

                    <div className="min-w-0">
                        <div className="truncate text-base font-semibold text-white/90">{title}</div>
                        <div className="text-xs text-white/60">{message}</div>
                    </div>
                </div>

                <div className="px-5 py-4">
                    <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white/75">
                        Tip: You can recreate this widget anytime by adding the same API again.
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-3">
                        <button
                            onClick={onClose}
                            disabled={loading}
                            className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/15 disabled:opacity-50"
                        >
                            {confirmText}
                        </button>

                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            {loading ? "Deleting..." : dangerText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
