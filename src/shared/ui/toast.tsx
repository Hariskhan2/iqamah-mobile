import { toast } from 'sonner-native';

type ToastOptions = {
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
};

export function showToast(message: string, options?: ToastOptions): void {
  const undo = Boolean(options?.onAction);
  toast(message, {
    duration: options?.duration ?? (undo ? 5000 : 3000),
    action:
      options?.actionLabel && options.onAction
        ? { label: options.actionLabel, onClick: options.onAction }
        : undefined,
  });
}
