import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import { authApi } from '../../api/authApi';
import IconLockDots from '../../components/Icon/IconLockDots';
import login_bg from "../../assets/images/login_bg.jpg";
import logo from "../../assets/images/shas-Logo.png";
import IconUser from '../../components/Icon/IconUser';
import IconEye from '../../components/Icon/IconEye';
import IconEyeClose from '../../components/Icon/IconEyeClose';
import { useSettings } from '../../context/SettingsContext';


const LoginBoxed = () => {
    const { logoUrl } = useSettings();
    const dispatch = useDispatch();
    useEffect(() => {
        dispatch(setPageTitle('Login'));
    });

    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const submitForm = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const data = await authApi.login({ username, password });
            
            if (data.success) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                navigate('/dashboard');
            } else {
                setError(data.message || 'Login failed');
            }
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || 'An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div
            className="relative flex min-h-screen items-center justify-end bg-cover bg-center bg-no-repeat px-6 py-10 sm:px-16 lg:px-28"
            style={{ backgroundImage: `url(${login_bg})` }}
        >
            <div
                className="relative"
            >
                {/* Logo */}
                <div className="mb-4 flex items-center justify-center gap-3">
                    <img src={logoUrl || logo} alt="Shas Jewelry" className="h-20 w-64 object-contain" />
                </div>
                <div className=' w-full max-w-[480px] bg-[#F1E3D4] backdrop-blur-md rounded-[20px] border border-[#F1E3D4] px-8 py-10 sm:px-12 sm:py-12' style={{ boxShadow: '0 20px 60px -10px rgba(161, 94, 6, 0.88), 0 8px 24px -8px rgba(102, 58, 4, 0.7)' }}>
                    {/* Heading */}
                    <div className="mb-8 text-center">
                        <h1 className="text-2xl sm:text-3xl font-bold text-[#7a2e1d]" style={{ fontFamily: 'Georgia, serif' }}>
                            Welcome
                        </h1>
                        <p className="mt-1 text-sm text-gray-500">Sign in to continue to your account</p>
                    </div>

                    {/* Form */}
                    <form className="space-y-5" onSubmit={submitForm}>
                        {error && <div className="text-red-500 text-sm text-center font-semibold bg-red-100 p-2 rounded">{error}</div>}
                        <div className="relative group">
                            <label className='text-sm'>Username</label>
                            <span className="absolute start-4 top-12 -translate-y-1/2 text-gray-400 transition-all duration-200 group-focus-within:opacity-0 group-focus-within:-translate-x-2">
                                <IconUser />
                            </span>
                            <input
                                type="text"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full border border-[#ECE2D2] bg-[#FBF6ED] rounded-[10px] pl-[42px] pr-[14px] py-[10px] text-[14px] text-[#3B2F28] outline-none box-border focus:border-[#CF8F42] focus:ring-1 focus:ring-[#CF8F42] transition"
                            />
                        </div>
                        <div className="relative group">
                            <div className="flex items-center justify-between gap-2">
                                <label className='text-sm'>Password</label>
                                {/* <a href="#" className="font-medium text-[#c9974a] hover:underline text-[12px]">
                                    Forgot Password?
                                </a> */}
                            </div>
                            <span className="absolute start-4 top-12 -translate-y-1/2 text-gray-400 transition-all duration-200 group-focus-within:opacity-0 group-focus-within:-translate-x-2">
                                <IconLockDots fill={true} />
                            </span>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full border border-[#ECE2D2] bg-[#FBF6ED] rounded-[10px] pl-[42px] pr-[42px] py-[10px] text-[14px] text-[#3B2F28] outline-none box-border focus:border-[#CF8F42] focus:ring-1 focus:ring-[#CF8F42] transition"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute end-4 top-12 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                                {showPassword ? <IconEyeClose /> : <IconEye />}
                            </button>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                            <label className="flex cursor-pointer items-center gap-2 text-gray-600">
                                <input type="checkbox" className="h-4 w-4 rounded border-gray-200 text-[#c9974a] focus:ring-[#c9974a]/40" />
                                <span>Remember Me</span>
                            </label>

                        </div>
                        <button type="submit"
                            disabled={isLoading}
                            className="btn w-full rounded-xl py-3.5 text-base font-semibold text-white shadow-lg transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            style={{ background: 'linear-gradient(90deg, #d99a3e 0%, #c9802f 100%)' }}
                        >
                            {isLoading ? 'Logging in...' : 'Login'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default LoginBoxed;
