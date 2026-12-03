import React from 'react';

interface ErrorModalProps {
  message: string;
  onClose: () => void;
}

export const ErrorModal: React.FC<ErrorModalProps> = ({ message, onClose }) => {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-black border border-red-500/50 rounded-2xl p-6 max-w-md w-full shadow-[0_0_50px_rgba(239,68,68,0.2)]">
        <h2 className="text-red-500 font-black uppercase tracking-widest mb-4">Lỗi Hệ Thống</h2>
        <p className="text-white font-mono text-sm mb-6">{message}</p>
        <button 
          onClick={onClose}
          className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors"
        >
          Đóng
        </button>
      </div>
    </div>
  );
};
