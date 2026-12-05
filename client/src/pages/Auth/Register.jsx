import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import InputField from '../../components/common/InputField';
import OtpInput from '../../components/common/OtpInput';
import Button from '../../components/common/Button';
import { authService } from '../../services/auth.service';
import AuthLayout from '../../components/layout/AuthLayout';

const Register = () => {
  const [formData, setFormData] = useState({ 
    username: '', 
    email: '', 
    otpCode: '',
    password: '',
    role: 'user',
    agreed: false
  });
  
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [apiMessage, setApiMessage] = useState({ type: '', text: '' });
  
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { id, value, type, checked } = e.target;
    setFormData((prev) => ({ 
      ...prev, 
      [id]: type === 'checkbox' ? checked : value 
    }));
    if (errors[id]) {
      setErrors((prev) => ({ ...prev, [id]: '' }));
    }
  };

  const handleSendOtp = async () => {
    setApiMessage({ type: '', text: '' });
    
    // Validate only username, email, password before sending OTP
    const newErrors = {};
    if (!formData.username) newErrors.username = 'Vui lòng nhập họ và tên';
    if (!formData.email) {
      newErrors.email = 'Vui lòng nhập email';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email không hợp lệ';
    }
    if (!formData.password) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mật khẩu ít nhất 6 ký tự';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSendingOtp(true);
    try {
      const res = await authService.register({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role
      });
      setApiMessage({ type: 'success', text: res.message || 'Mã OTP đã được gửi đến email của bạn.' });
    } catch (error) {
      setApiMessage({ type: 'error', text: error.message || 'Đăng ký thất bại. Email hoặc username có thể đã tồn tại.' });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const validateFull = () => {
    const newErrors = {};
    if (!formData.username) newErrors.username = 'Vui lòng nhập họ và tên';
    if (!formData.email) newErrors.email = 'Vui lòng nhập email';
    if (!formData.otpCode) newErrors.otpCode = 'Vui lòng nhập mã OTP';
    if (!formData.password) newErrors.password = 'Vui lòng nhập mật khẩu';
    if (!formData.agreed) newErrors.agreed = 'Bạn cần đồng ý với điều khoản';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiMessage({ type: '', text: '' });
    
    if (!validateFull()) return;
    
    setIsLoading(true);
    try {
      // Gọi verifyOtp để kích hoạt tài khoản
      await authService.verifyOtp(formData.email, formData.otpCode);
      setApiMessage({ type: 'success', text: 'Tạo tài khoản thành công! Đang chuyển hướng...' });
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (error) {
      setApiMessage({ type: 'error', text: error.message || 'Xác thực OTP thất bại.' });
    } finally {
      setIsLoading(false);
    }
  };

  const UserIcon = (
    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );

  const MailIcon = (
    <svg className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );

  const LockIcon = (
    <svg className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  );

  return (
    <AuthLayout
      title="Tạo tài khoản"
      subtitle="Tham gia cùng hàng ngàn học viên tại EduLingo ngay hôm nay."
    >
          {/* Toggle Login/Register */}
          <div className="flex p-1 bg-gray-100/80 rounded-xl mb-6">
            <Link to="/login" className="flex-1 py-2.5 text-sm font-medium rounded-lg text-gray-500 hover:text-gray-900 text-center transition-all">
              Đăng nhập
            </Link>
            <button className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-white shadow-sm text-gray-900 transition-all">
              Đăng ký
            </button>
          </div>

          {apiMessage.text && (
            <div className={`p-4 text-sm rounded-xl border flex items-start ${apiMessage.type === 'error' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-green-50 text-green-700 border-green-100'}`}>
              {apiMessage.type === 'error' ? (
                <svg className="w-5 h-5 mr-2 shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 mr-2 shrink-0 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              {apiMessage.text}
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <InputField
              id="username"
              type="text"
              label="Họ và tên"
              placeholder="Nguyễn Văn A"
              value={formData.username}
              onChange={handleChange}
              error={errors.username}
              icon={UserIcon}
            />

            <InputField
              id="email"
              type="email"
              label="Địa chỉ Email"
              placeholder="ban@edulingo.vn"
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              icon={MailIcon}
            />

            {/* OTP Field with Send Button */}
            <div>
              <div className="flex justify-between items-end mb-2">
                <label className="block text-sm font-medium text-gray-700">Mã OTP</label>
                <button 
                  type="button" 
                  onClick={handleSendOtp}
                  disabled={isSendingOtp}
                  className="text-brand-600 hover:text-brand-700 text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {isSendingOtp ? 'Đang gửi...' : 'Nhận mã OTP'}
                </button>
              </div>
              <OtpInput 
                value={formData.otpCode}
                onChange={handleChange}
                error={errors.otpCode}
              />
            </div>
            
            <InputField
              id="password"
              type="password"
              label="Mật khẩu"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              error={errors.password}
              icon={LockIcon}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tôi là...</label>
              <div className="grid grid-cols-2 gap-4">
                <label className={`flex items-center p-3 border rounded-xl cursor-pointer transition-all ${formData.role === 'user' ? 'border-[#2f6345] bg-[#f0f6f3]' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <input type="radio" name="role" checked={formData.role === 'user'} onChange={() => setFormData({...formData, role: 'user'})} className="hidden" />
                  <svg className={`w-5 h-5 mr-3 ${formData.role === 'user' ? 'text-[#2f6345]' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  </svg>
                  <span className={`text-sm font-medium ${formData.role === 'user' ? 'text-[#1f3f2d]' : 'text-gray-600'}`}>Học viên</span>
                </label>
                <label className={`flex items-center p-3 border rounded-xl cursor-pointer transition-all ${formData.role === 'teacher' ? 'border-[#2f6345] bg-[#f0f6f3]' : 'border-gray-200 hover:bg-gray-50'}`}>
                  <input type="radio" name="role" checked={formData.role === 'teacher'} onChange={() => setFormData({...formData, role: 'teacher'})} className="hidden" />
                  <svg className={`w-5 h-5 mr-3 ${formData.role === 'teacher' ? 'text-[#2f6345]' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className={`text-sm font-medium ${formData.role === 'teacher' ? 'text-[#1f3f2d]' : 'text-gray-600'}`}>Giáo viên</span>
                </label>
              </div>
            </div>

            <div className="flex items-center pt-2">
              <input
                id="agreed"
                type="checkbox"
                checked={formData.agreed}
                onChange={handleChange}
                className="h-4 w-4 text-[#2f6345] focus:ring-[#2f6345] border-gray-300 rounded cursor-pointer"
              />
              <label htmlFor="agreed" className="ml-3 block text-sm text-gray-600 cursor-pointer">
                Tôi đồng ý với <Link to="/terms-of-service" className="text-[#2f6345] font-semibold hover:underline">Điều khoản dịch vụ</Link> và <Link to="/privacy-policy" className="text-[#2f6345] font-semibold hover:underline">Chính sách bảo mật</Link>.
              </label>
            </div>
            {errors.agreed && <p className="mt-1 text-sm text-red-500">{errors.agreed}</p>}

            <Button 
              type="submit" 
              isLoading={isLoading} 
              className="!bg-brand-600 hover:!bg-brand-700 min-h-[44px] !py-3 !rounded-xl text-base shadow-md w-full transition-all mt-4"
            >
              Tạo tài khoản
            </Button>
          </form>

          <p className="text-sm text-center text-gray-600 mt-10">
            Đã có tài khoản? <Link to="/login" className="text-[#2f6345] font-bold hover:underline">Đăng nhập</Link>
          </p>
    </AuthLayout>
  );
};

export default Register;
