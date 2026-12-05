class ToastManager {
  constructor() {
    this.toasts = [];
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach((l) => l(this.toasts));
  }

  add(message, type = "info", duration = 3000) {
    const id = Date.now() + Math.random();
    this.toasts = [...this.toasts, { id, message, type, duration }];
    this.notify();
  }

  remove(id) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  success(msg, duration) {
    this.add(msg, "success", duration);
  }
  error(msg, duration) {
    this.add(msg, "error", duration);
  }
  warning(msg, duration) {
    this.add(msg, "warning", duration);
  }
  info(msg, duration) {
    this.add(msg, "info", duration);
  }
}

export const toast = new ToastManager();

