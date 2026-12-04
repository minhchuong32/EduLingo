import React from 'react';
import { Download } from 'lucide-react';

/**
 * ExportButton
 *
 * Props:
 *   onExport  () => void
 *   loading   bool
 */
const ExportButton = ({ onExport, loading }) => (
  <button
    id="dashboard-export-btn"
    onClick={onExport}
    disabled={loading}
    className="
      flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold
      bg-white border-2 border-[#045e3f] text-[#045e3f]
      hover:bg-[#045e3f] hover:text-white
      transition-all duration-200 shadow-sm
      disabled:opacity-60 disabled:cursor-not-allowed
    "
  >
    <Download size={15} className={loading ? 'animate-bounce' : ''} />
    {loading ? 'Đang xuất...' : 'Xuất CSV'}
  </button>
);

export default ExportButton;
