import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  
  const orderId = searchParams.get('vnp_TxnRef') || 'N/A';
  const amountRaw = searchParams.get('vnp_Amount');
  const amount = amountRaw ? parseInt(amountRaw) / 100 : 0;
  const transactionNo = searchParams.get('vnp_TransactionNo') || 'N/A';
  const bankCode = searchParams.get('vnp_BankCode') || 'N/A';
  const courseId = searchParams.get('courseId');
  
  // Format vnp_PayDate (YYYYMMDDHHmmss) to DD/MM/YYYY HH:mm:ss
  const payDateRaw = searchParams.get('vnp_PayDate');
  let formattedDate = 'N/A';
  if (payDateRaw && payDateRaw.length === 14) {
    const year = payDateRaw.substring(0, 4);
    const month = payDateRaw.substring(4, 6);
    const day = payDateRaw.substring(6, 8);
    const hour = payDateRaw.substring(8, 10);
    const minute = payDateRaw.substring(10, 12);
    const second = payDateRaw.substring(12, 14);
    formattedDate = `${day}/${month}/${year} ${hour}:${minute}:${second}`;
  }

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 transition-all hover:shadow-2xl">
        {/* Header decoration */}
        <div className="bg-[#1f3f2d] p-8 text-center relative overflow-hidden flex flex-col items-center">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-green-900 to-black"></div>
          
          {/* Animated Success Checkmark Ring */}
          <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-4 border-2 border-green-500/30 animate-pulse">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center shadow-lg">
              <svg className="w-9.5 h-9.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
          
          <h2 className="text-2xl font-extrabold text-white tracking-tight z-10">Thanh toán thành công!</h2>
          <p className="text-green-200/80 text-sm mt-1 z-10">Cảm ơn bạn đã đăng ký khóa học tại EduLingo</p>
        </div>

        {/* Payment details */}
        <div className="p-8 space-y-6">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center">Chi tiết giao dịch</h3>
            
            <div className="bg-gray-50 rounded-2xl p-5 space-y-3 border border-gray-100">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Mã đơn hàng</span>
                <span className="font-semibold text-gray-800 break-all ml-4 text-right">{orderId}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Số tiền thanh toán</span>
                <span className="font-bold text-green-700">{formatCurrency(amount)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Ngân hàng thanh toán</span>
                <span className="font-semibold text-gray-800">{bankCode}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Mã giao dịch VNPay</span>
                <span className="font-semibold text-gray-800 break-all ml-4 text-right">{transactionNo}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Thời gian giao dịch</span>
                <span className="font-semibold text-gray-800">{formattedDate}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col space-y-3 pt-2">
            <Link 
              to={courseId ? `/courses/${courseId}` : "/user/profile"}
              className="w-full bg-[#2f6345] hover:bg-[#1f3f2d] text-white text-center py-3.5 px-6 rounded-2xl font-semibold transition-all shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 flex items-center justify-center space-x-2"
            >
              <span>Bắt đầu học ngay</span>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
              </svg>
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

export default PaymentSuccess;
