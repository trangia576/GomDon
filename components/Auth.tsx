
import React, { useState } from 'react';
import { authService } from '../services/authService';
import { User } from '../types';
import { UserPlus, LogIn, MapPin, Phone, User as UserIcon, ShieldAlert } from 'lucide-react';

interface AuthProps {
  onLoginSuccess: (user: User) => void;
}

export const Auth: React.FC<AuthProps> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  
  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Register State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [building, setBuilding] = useState('');
  
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = authService.login(username, password);
    if (user) {
      onLoginSuccess(user);
    } else {
      setError('Sai tên đăng nhập hoặc mật khẩu');
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !fullName || !phone || !building) {
      setError('Vui lòng điền đầy đủ thông tin');
      return;
    }
    const res = authService.register(username, password, fullName, phone, building);
    if (typeof res === 'string') {
      setError(res);
    } else {
      onLoginSuccess(res);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 to-white flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-primary mb-2">GomDon Food</h1>
          <p className="text-gray-500">Đặt chung - Ship rẻ - Giao nhanh</p>
        </div>

        <div className="flex gap-4 mb-6 bg-gray-100 p-1 rounded-lg">
          <button 
            className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${isLogin ? 'bg-white shadow text-primary' : 'text-gray-500'}`}
            onClick={() => { setIsLogin(true); setError(''); }}
          >
            Đăng Nhập
          </button>
          <button 
            className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${!isLogin ? 'bg-white shadow text-primary' : 'text-gray-500'}`}
            onClick={() => { setIsLogin(false); setError(''); }}
          >
            Đăng Ký
          </button>
        </div>

        {error && <div className="bg-red-50 text-red-500 text-sm p-3 rounded-lg mb-4 text-center">{error}</div>}

        {isLogin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
               <label className="block text-xs font-bold text-gray-700 mb-1">Tài khoản</label>
               <input 
                 type="text" 
                 className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 focus:border-primary focus:outline-none"
                 value={username}
                 onChange={e => setUsername(e.target.value)}
                 placeholder="Nhập tên đăng nhập"
               />
            </div>
            <div>
               <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu</label>
               <input 
                 type="password" 
                 className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 focus:border-primary focus:outline-none"
                 value={password}
                 onChange={e => setPassword(e.target.value)}
                 placeholder="Nhập mật khẩu"
               />
            </div>
            <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark shadow-lg shadow-orange-200 flex items-center justify-center gap-2">
              <LogIn size={20} /> Đăng Nhập
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3">
             <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tài khoản</label>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm focus:border-primary focus:outline-none" value={username} onChange={e => setUsername(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu</label>
                  <input type="password" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm focus:border-primary focus:outline-none" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
             </div>
             
             <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Họ tên hiển thị</label>
                <div className="relative">
                  <UserIcon size={16} className="absolute left-3 top-2.5 text-gray-400"/>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 pl-9 text-sm focus:border-primary focus:outline-none" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nguyễn Văn A" />
                </div>
             </div>
             
             <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Số điện thoại</label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-2.5 text-gray-400"/>
                  <input type="tel" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 pl-9 text-sm focus:border-primary focus:outline-none" value={phone} onChange={e => setPhone(e.target.value)} placeholder="09xxxx" />
                </div>
             </div>

             <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tòa nhà (để giao hàng)</label>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3 top-2.5 text-gray-400"/>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 pl-9 text-sm focus:border-primary focus:outline-none" value={building} onChange={e => setBuilding(e.target.value)} placeholder="S1.05 - Vinhomes Grand Park" />
                </div>
             </div>

             <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark shadow-lg shadow-orange-200 flex items-center justify-center gap-2 mt-2">
               <UserPlus size={20} /> Đăng Ký Ngay
             </button>
          </form>
        )}
      </div>
    </div>
  );
};
