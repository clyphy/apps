
import React from 'react';

interface ModalProps {
  isVisible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isVisible, onClose, children }) => {
  if (!isVisible) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-brand-bg rounded-lg shadow-2xl p-6 w-full max-w-md border-2 border-brand-teal"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
        <button
          onClick={onClose}
          className="mt-6 w-full bg-brand-teal text-brand-dark font-bold py-2 px-4 rounded-lg hover:bg-brand-green transition-colors duration-300"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default Modal;
