import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getCourseById, createOrder, validateCoupon } from '../../services/api';
import { authService } from '../../services/auth.service';

const Checkout = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Payment gateway choice (defaults to vnpay)
  const [paymentMethod, setPaymentMethod] = useState('vnpay');

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, percent }
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  useEffect(() => {
    const checkAuthAndFetchData = async () => {
      setLoading(true);
      setError('');

      // Check login status
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      const role = localStorage.getItem('role');

      if (isLoggedIn !== 'true' || !role) {
        // Redirect to login page
        navigate('/login');
        return;
      }

      try {
        // Fetch user profile
        const userRes = await authService.getProfile(role);
        if (userRes && userRes.data) {
          setUser(userRes.data);
        }

        // Fetch course details
        const courseData = await getCourseById(courseId);
        setCourse(courseData);
      } catch (err) {
        console.error("Lỗi khi tải thông tin checkout:", err);
        setError(err.message || "Không thể tải thông tin thanh toán. Vui lòng đăng nhập lại.");
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndFetchData();
  }, [courseId, navigate]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    
    if (!couponCode.trim()) {
      setCouponError('Vui lòng nhập mã giảm giá.');
      return;
    }

    const code = couponCode.trim().toUpperCase();
    try {
      setValidatingCoupon(true);
      const res = await validateCoupon(code);
      setAppliedCoupon({ code: res.code, percent: res.percent });
      setCouponSuccess(`Áp dụng mã ${res.code} thành công! Giảm thêm ${res.percent}% học phí.`);
    } catch (err) {
      setCouponError(err.message || 'Mã giảm giá không chính xác hoặc đã hết hạn.');
      setAppliedCoupon(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponSuccess('');
    setCouponError('');
  };

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    setError('');

    try {
      // In real scenarios, coupons would be sent to the backend.
      // Here we invoke createOrder directly as backend processes it.
      const res = await createOrder(courseId, paymentMethod);
      
      if (res && res.payUrl) {
        // Redirect to gateway URL
        window.location.href = res.payUrl;
      } else {
        throw new Error("Không thể khởi tạo đường dẫn thanh toán từ máy chủ.");
      }
    } catch (err) {
      console.error("Lỗi đặt hàng:", err);
      setError(err.message || "Đã xảy ra lỗi khi tạo đơn hàng. Vui lòng thử lại.");
      setCheckoutLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-[#1f3f2d] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 mt-4 font-semibold">Đang chuẩn bị thông tin đặt hàng...</p>
        </div>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
        <div className="bg-white rounded-3xl border border-red-100 shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Đã xảy ra lỗi</h3>
          <p className="text-sm text-gray-500 mb-6">{error}</p>
          <Link to="/courses" className="px-6 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-xl shadow-lg transition-all inline-block">
            Quay lại Khóa học
          </Link>
        </div>
      </div>
    );
  }

  // Calculate pricing logic
  const originalPrice = course.price || 0;
  const currentPrice = course.discountPrice !== null && course.discountPrice !== undefined ? course.discountPrice : originalPrice;
  const directDiscount = originalPrice - currentPrice;
  
  // Coupon discount
  let couponDiscount = 0;
  if (appliedCoupon) {
    couponDiscount = Math.round((currentPrice * appliedCoupon.percent) / 100);
  }

  const finalAmount = currentPrice - couponDiscount;

  return (
    <div className="min-h-screen bg-gray-50/50 pt-28 pb-16 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb */}
        <nav className="flex text-sm font-medium text-gray-500 mb-8 items-center gap-2">
          <Link to="/" className="hover:text-gray-900 transition-colors">Trang chủ</Link>
          <span>/</span>
          <Link to="/courses" className="hover:text-gray-900 transition-colors">Khóa học</Link>
          <span>/</span>
          <span className="text-[#1f3f2d] font-bold">Thanh toán đặt hàng</span>
        </nav>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-2xl border border-red-100 flex items-start">
            <svg className="w-5 h-5 mr-2 shrink-0 text-red-500 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="font-bold">Đã xảy ra lỗi khi thanh toán</p>
              <p className="text-xs mt-1 text-red-600">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left panel: Billing & Payment Gateway */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* User Profile Info Card */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 pb-3 border-b border-gray-50">
                <span className="w-1.5 h-6 bg-[#1f3f2d] rounded-full inline-block"></span>
                Thông tin học viên
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 block mb-1 font-semibold">Tên đăng nhập</span>
                  <span className="text-sm font-bold text-gray-800">{user?.username}</span>
                </div>
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <span className="text-xs text-gray-400 block mb-1 font-semibold">Địa chỉ Email</span>
                  <span className="text-sm font-bold text-gray-800 truncate block">{user?.email}</span>
                </div>
              </div>

              <div className="mt-4 p-4 bg-green-50/50 rounded-2xl border border-green-100/50 flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-green-500 text-white flex items-center justify-center text-xs shrink-0 mt-0.5">✓</div>
                <p className="text-xs text-[#1f3f2d] font-semibold leading-relaxed">
                  Quyền lợi học tập sẽ được cấp tự động cho tài khoản này ngay khi thanh toán thành công.
                </p>
              </div>
            </div>

            {/* Payment Method Selector Card */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 pb-3 border-b border-gray-50">
                <span className="w-1.5 h-6 bg-[#1f3f2d] rounded-full inline-block"></span>
                Phương thức thanh toán
              </h2>

              <div className="space-y-3">
                
                {/* VNPay Gateway Option */}
                <div 
                  onClick={() => setPaymentMethod('vnpay')}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                    paymentMethod === 'vnpay' 
                      ? 'border-[#1f3f2d] bg-[#1f3f2d]/5 shadow-sm' 
                      : 'border-gray-100 hover:border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-xs shadow-md transition-colors ${
                      paymentMethod === 'vnpay' ? 'bg-[#005baa]' : 'bg-gray-400'
                    }`}>
                      VNPAY
                    </div>
                    <div>
                      <span className="text-sm font-bold text-gray-800 block">Thanh toán qua cổng VNPay</span>
                      <span className="text-xs text-gray-400 font-medium block mt-0.5 leading-normal">
                        Hỗ trợ Thẻ ATM nội địa, Internet Banking, Thẻ quốc tế & quét mã QR Code
                      </span>
                    </div>
                  </div>
                  
                  {/* Custom Checkbox indicator */}
                  <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                    paymentMethod === 'vnpay' 
                      ? 'border-[#1f3f2d] bg-[#1f3f2d] text-white' 
                      : 'border-gray-300 bg-white'
                  }`}>
                    {paymentMethod === 'vnpay' && (
                      <svg className="w-4.5 h-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                </div>

              </div>

              <div className="mt-6 text-center text-xs text-gray-400 flex items-center justify-center gap-1.5 font-medium">
                <svg className="w-4.5 h-4.5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Hệ thống mã hóa bảo mật giao dịch trực tuyến SSL 256-bit
              </div>
            </div>

          </div>

          {/* Right panel: Order Summary & Checkout Action */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden">
              
              {/* Product brief info */}
              <div className="p-6 bg-gray-50/50 border-b border-gray-100 flex gap-4 items-center">
                <img 
                  src={course.thumbnailUrl || "https://images.unsplash.com/photo-1513258496099-481620d4ce8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"} 
                  alt={course.title}
                  className="w-16 h-16 rounded-xl object-cover border border-gray-200 bg-white flex-shrink-0"
                />
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-green-100 text-[#1f3f2d] text-[10px] font-black uppercase tracking-wider">
                    {course.category || 'Ngoại ngữ'}
                  </span>
                  <h3 className="text-sm font-bold text-gray-900 mt-1 line-clamp-2 leading-snug">
                    {course.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">Giảng viên: {course.teacherId?.username || 'EduLingo Expert'}</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Coupon Code Input */}
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Mã giảm giá / Quà tặng</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="EDULINGO10, GIAM20..." 
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      disabled={appliedCoupon || validatingCoupon}
                      className={`flex-1 px-4 py-2.5 text-sm rounded-xl border focus:outline-none uppercase font-semibold disabled:bg-gray-50 disabled:text-gray-400 transition-colors ${
                        couponError 
                          ? 'border-red-500 focus:border-red-500 bg-red-50/10' 
                          : 'border-gray-200 focus:border-[#1f3f2d]'
                      }`}
                    />
                    {appliedCoupon ? (
                      <button 
                        type="button"
                        onClick={handleRemoveCoupon}
                        disabled={validatingCoupon}
                        className="px-4 py-2.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl border border-red-100 transition-colors disabled:opacity-50"
                      >
                        Gỡ bỏ
                      </button>
                    ) : (
                      <button 
                        type="submit"
                        disabled={validatingCoupon}
                        className="px-5 py-2.5 text-xs font-bold text-[#1f3f2d] bg-green-50 hover:bg-green-100 rounded-xl border border-green-200 transition-colors disabled:opacity-50"
                      >
                        {validatingCoupon ? 'Đang áp dụng...' : 'Áp dụng'}
                      </button>
                    )}
                  </div>
                  
                  {couponError && <p className="text-xs font-semibold text-red-600 mt-1">{couponError}</p>}
                  {couponSuccess && <p className="text-xs font-semibold text-green-700 mt-1">{couponSuccess}</p>}
                </form>

                {/* Billing details table */}
                <div className="space-y-3 pt-4 border-t border-gray-50 text-sm">
                  <div className="flex justify-between items-center text-gray-500">
                    <span>Học phí gốc</span>
                    <span className="font-semibold">{originalPrice.toLocaleString()}đ</span>
                  </div>

                  {directDiscount > 0 && (
                    <div className="flex justify-between items-center text-red-500">
                      <span>Khuyến mãi trực tiếp</span>
                      <span className="font-semibold">-{directDiscount.toLocaleString()}đ</span>
                    </div>
                  )}

                  {appliedCoupon && (
                    <div className="flex justify-between items-center text-green-700 font-semibold">
                      <span>Mã giảm giá ({appliedCoupon.code})</span>
                      <span>-{couponDiscount.toLocaleString()}đ</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-gray-500">
                    <span>Phí giao dịch</span>
                    <span className="font-bold text-green-700">Miễn phí</span>
                  </div>

                  {/* Final payment total */}
                  <div className="pt-4 border-t border-gray-100 flex justify-between items-baseline">
                    <span className="text-base font-extrabold text-gray-900">Tổng cộng</span>
                    <div className="text-right">
                      <span className="text-2xl font-black text-[#2f6345]">
                        {finalAmount.toLocaleString()}đ
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-1">Đã bao gồm thuế giá trị gia tăng</span>
                    </div>
                  </div>
                </div>

                {/* Checkout CTA button */}
                <button
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                  className="w-full py-4 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-extrabold rounded-2xl shadow-lg shadow-green-950/20 active:scale-98 transition-all flex items-center justify-center gap-2.5 disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {checkoutLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Đang kết nối cổng VNPay...</span>
                    </>
                  ) : (
                    <>
                      <span>Thanh toán ngay</span>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </>
                  )}
                </button>

                <p className="text-[11px] text-gray-400 text-center leading-normal max-w-xs mx-auto">
                  Bằng cách hoàn tất giao dịch, bạn đồng ý với <a href="#" className="text-[#1f3f2d] font-bold hover:underline">Điều khoản điều kiện mua hàng</a> của EduLingo.
                </p>

              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

export default Checkout;
