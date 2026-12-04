import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';

const PaymentFailed = () => {
  const [searchParams] = useSearchParams();
  
  const orderId = searchParams.get('vnp_TxnRef') || 'N/A';
  const responseCode = searchParams.get('vnp_ResponseCode') || 'N/A';
  const courseId = searchParams.get('courseId');

  // Map response codes to clear explanations
  const getErrorMessage = (code) => {
    switch (code) {
      case '24':
        return 'Giao dịch không thành công do bạn đã hủy yêu cầu thanh toán.';
      case '15':
        return 'Giao dịch không thành công do thẻ/tài khoản của bạn đã bị khóa hoặc chưa đăng ký dịch vụ thanh toán trực tuyến.';
      case '09':
        return 'Giao dịch không thành công do tài khoản của bạn không đủ số dư.';
      case '11':
        return 'Giao dịch không thành công do hết hạn thời gian chờ xác nhận thanh toán.';
      case '97':
        return 'Giao dịch thất bại do chữ ký xác thực không hợp lệ (Checksum failed).';
      default:
        return 'Thanh toán không thành công hoặc đã xảy ra lỗi trong quá trình xử lý.';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 transition-all hover:shadow-2xl">
        {/* Header decoration */}
        <div className="bg-red-950 p-8 text-center relative overflow-hidden flex flex-col items-center">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-red-900 to-black"></div>
          
          {/* Animated Error Cross Ring */}
          <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-4 border-2 border-red-500/30 animate-pulse">
            <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center shadow-lg">
              <svg className="w-9.5 h-9.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          </div>
          
          <h2 className="text-2xl font-extrabold text-white tracking-tight z-10">Thanh toán thất bại!</h2>
          <p className="text-red-200/80 text-sm mt-1 z-10">Yêu cầu thanh toán không thể hoàn thành</p>
        </div>

        {/* Error Details */}
        <div className="p-8 space-y-6">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center">Thông tin giao dịch</h3>
            
            <div className="bg-red-50/50 rounded-2xl p-5 space-y-3 border border-red-100/50">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Mã đơn hàng</span>
                <span className="font-semibold text-gray-800 break-all ml-4 text-right">{orderId}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Mã lỗi VNPay</span>
                <span className="font-semibold text-red-600">{responseCode}</span>
              </div>
              <div className="border-t border-red-100/30 pt-3 text-sm">
                <span className="text-gray-500 block mb-1">Chi tiết lỗi</span>
                <p className="text-gray-700 leading-relaxed font-medium">
                  {getErrorMessage(responseCode)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col space-y-3 pt-2">
            <Link 
              to={courseId ? `/checkout/${courseId}` : "/courses"}
              className="w-full bg-[#2f6345] hover:bg-[#1f3f2d] text-white text-center py-3.5 px-6 rounded-2xl font-semibold transition-all shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 flex items-center justify-center space-x-2"
            >
              <span>Thử thanh toán lại</span>
            </Link>
            
            <Link 
              to="/"
              className="w-full bg-white hover:bg-gray-50 text-gray-700 text-center py-3.5 px-6 rounded-2xl font-semibold transition-all border border-gray-200 flex items-center justify-center space-x-2"
            >
              <span>Về trang chủ</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailed;
