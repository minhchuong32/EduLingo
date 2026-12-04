import React, { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, Info, XCircle, X } from 'lucide-react';

class ToastManager {
  constructor() {
    this.toasts = [];
    this.listeners = [];
  }
  
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(l => l(this.toasts));
  }

  add(message, type = 'info', duration = 3000) {
    const id = Date.now() + Math.random();
    this.toasts = [...this.toasts, { id, message, type, duration }];
    this.notify();
  }

  remove(id) {
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.notify();
  }

  success(msg, duration) { this.add(msg, 'success', duration); }
  error(msg, duration) { this.add(msg, 'error', duration); }
  warning(msg, duration) { this.add(msg, 'warning', duration); }
  info(msg, duration) { this.add(msg, 'info', duration); }
}

export const toast = new ToastManager();

const ToastItem = ({ id, message, type, duration, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (duration) {
      const timer = setTimeout(() => {
        setIsClosing(true);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration]);

  useEffect(() => {
    if (isClosing) {
      const timer = setTimeout(() => {
        onClose();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isClosing, onClose]);

  const styles = {
    success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: <CheckCircle className="text-green-500" size={20} /> },
    error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: <XCircle className="text-red-500" size={20} /> },
    warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', icon: <AlertCircle className="text-yellow-500" size={20} /> },
    info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: <Info className="text-blue-500" size={20} /> },
  };

  const currentStyle = styles[type] || styles.info;

  return (
    <div 
      className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${currentStyle.bg} ${currentStyle.border} ${currentStyle.text} transition-all duration-300 ease-in-out
        ${isClosing ? 'opacity-0 translate-x-8' : 'opacity-100 translate-x-0'}
      `}
    >
      {currentStyle.icon}
      <p className="text-sm font-semibold mr-2">{message}</p>
      <button 
        onClick={() => setIsClosing(true)} 
        className="ml-auto text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
      >
        <X size={16} />
      </button>
    </div>
  );
};

export const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    return toast.subscribe((newToasts) => {
      setToasts(newToasts);
    });
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} onClose={() => toast.remove(t.id)} />
      ))}
    </div>
  );
};
