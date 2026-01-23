
import { User } from '../types';

const USERS_KEY = 'GOMDON_USERS';
const CURRENT_USER_KEY = 'GOMDON_CURRENT_USER';

// --- CẤU HÌNH MẬT KHẨU ADMIN ---
// Bạn hãy thay đổi chuỗi '123' bên dưới thành mật khẩu bí mật của riêng bạn.
// Nếu bạn deploy lên Vercel/Netlify, bạn có thể dùng process.env.ADMIN_PASSWORD
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '123'; 
// ---------------------------------

const initUsers = () => {
  const users = getUsers();
  const adminIndex = users.findIndex(u => u.username === ADMIN_USERNAME);
  
  const adminData: User = {
    id: 'admin',
    username: ADMIN_USERNAME,
    password: ADMIN_PASSWORD,
    role: 'admin',
    fullName: 'Quản Trị Viên',
    phone: '0909000111'
  };

  // Logic mới: Luôn cập nhật lại mật khẩu admin từ constant ADMIN_PASSWORD mỗi khi app chạy
  // Điều này đảm bảo nếu bạn đổi pass trong code, localStorage sẽ tự cập nhật theo.
  if (adminIndex === -1) {
    users.push(adminData);
  } else {
    // Nếu password trong storage khác password trong code, cập nhật lại
    if (users[adminIndex].password !== ADMIN_PASSWORD) {
        users[adminIndex] = adminData;
    } else {
        return; // Không có gì thay đổi
    }
  }
  saveUsers(users);
};

const getUsers = (): User[] => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveUsers = (users: User[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const authService = {
  login: (username: string, password: string): User | null => {
    initUsers(); // Đảm bảo admin luôn tồn tại và đúng mật khẩu
    const users = getUsers();
    
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      return user;
    }
    return null;
  },

  register: (username: string, password: string, fullName: string, phone: string, building: string): User | string => {
    initUsers();
    const users = getUsers();
    if (users.find(u => u.username === username)) {
      return "Tên đăng nhập đã tồn tại";
    }

    const newUser: User = {
      id: `u${Date.now()}`,
      username,
      password,
      role: 'customer',
      fullName,
      phone,
      building
    };

    users.push(newUser);
    saveUsers(users);
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
    return newUser;
  },

  logout: () => {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(CURRENT_USER_KEY);
    return data ? JSON.parse(data) : null;
  }
};
