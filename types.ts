
export interface MenuItem {
  id: string;
  name: string;
  price: number;
  image: string;
  imagePosition?: string; // CSS object-position (e.g., "50% 50%")
  imageScale?: number; // CSS transform scale
  description: string;
  rating: number;
  sold: number;
  type: 'main' | 'side';
}

export interface Restaurant {
  id: string;
  name: string;
  category: string;
  image: string;
  imagePosition?: string; // CSS object-position
  imageScale?: number; // CSS transform scale
  rating: number;
  distance: string;
  address: string;
  isVisible?: boolean; // Trạng thái ẩn/hiện quán
  baseShippingFee?: number; // Admin có thể set giá ship riêng cho quán
  menu: MenuItem[];
  
  // NEW FIELDS
  sortOrder?: number; // Số thứ tự ưu tiên hiển thị (nhỏ lên đầu)
  allowedSlots?: string[]; // Danh sách ID các slot được phép hiện. Nếu rỗng/undefined -> Hiện tất cả.
  openingTime?: string; // Giờ mở cửa (VD: "07:00")
  closingTime?: string; // Giờ đóng cửa (VD: "21:00")
}

export interface DeliverySlot {
  id: string;
  time: string;
  cutoffTime: string;
  label: string;
  currentUsers: number; 
  baseShipping: number; // Giá mặc định nếu quán không set
  discountedShipping: number;
  status: 'open' | 'closing_soon' | 'closed';
  isTomorrow?: boolean; // New field to explicit mark a slot as Tomorrow
}

export interface CartItem extends MenuItem {
  cartItemId: string; // Unique ID for the item in cart (to handle same item different notes)
  restaurantId: string;
  quantity: number;
  note?: string;
}

export enum PageView {
  AUTH = 'AUTH', // Màn hình đăng nhập
  HOME = 'HOME',
  RESTAURANT_DETAIL = 'RESTAURANT_DETAIL',
  CHECKOUT = 'CHECKOUT',
  PAYMENT_QR = 'PAYMENT_QR', // New: Màn hình quét mã QR
  ORDER_STATUS = 'ORDER_STATUS',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  CUSTOMER_ORDERS = 'CUSTOMER_ORDERS'
}

export type PaymentMethod = 'MOMO' | 'BANK' | 'ZALOPAY';

export interface OrderStatusStep {
  title: string;
  description: string;
  time: string;
  completed: boolean;
  active: boolean;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  building: string;
}

export interface User {
  id: string;
  username: string;
  password?: string; // Trong thực tế nên hash, demo lưu plain
  role: 'admin' | 'customer';
  fullName: string;
  phone: string;
  building?: string;
}

export interface BankConfig {
  bankId: string; // VD: MB, VCB, TCB
  accountNo: string;
  accountName: string;
  isEnabled: boolean;
}

export interface WalletConfig {
  phoneNumber: string;
  accountName: string;
  isEnabled: boolean;
}

export interface SystemConfig {
  maxMainPerFee: number; // Bao nhiêu món chính thì nhảy 1 mức ship (Default: 3)
  maxSidePerFee: number; // Bao nhiêu món phụ thì nhảy 1 mức ship (Default: 5)
  paymentConfig: {
    bank: BankConfig;
    momo: WalletConfig;
    zalopay: WalletConfig;
  };
}

export interface Order {
  id: string;
  userId: string; // Link tới user
  customer: CustomerInfo;
  cart: CartItem[];
  slotId: string;
  total: number;
  shippingFee: number;
  paymentMethod: PaymentMethod;
  note: string;
  createdAt: string;
  status: 'pending' | 'paid' | 'confirmed' | 'cooking' | 'picking' | 'hub' | 'delivering' | 'completed' | 'cancelled';
  statusLogs: { status: string; time: string }[];
}
