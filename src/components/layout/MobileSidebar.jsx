import React from "react";
import { X } from "lucide-react";
import Navitems from "./Navitems";

const MobileSidebar = ({ isOpen, onClose, developerInfo }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-[272px] max-w-[85vw] h-full bg-white shadow-2xl z-10 flex flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute top-4 right-3 z-20 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
        >
          <X size={18} />
        </button>
        <Navitems onNavigate={onClose} developerInfo={developerInfo} />
      </div>
    </div>
  );
};

export default MobileSidebar;
