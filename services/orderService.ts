
import { Order, CartItem, CustomerInfo, PaymentMethod } from '../types';

// Key để lưu trữ trong LocalStorage (Giả lập Database)
const STORAGE_KEY = 'GOMDON_ORDERS';

// Helper để lấy tất cả đơn
const getStoredOrders = (): Order[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

// Helper để lưu
const saveOrders = (orders: Order[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
};

export const orderService = {
  // 1. Tạo đơn hàng mới (Khách hàng gọi)
  createOrder: (
    userId: string,
    customer: CustomerInfo, 
    cart: CartItem[], 
    slotId: string, 
    total: number, 
    shippingFee: number, 
    paymentMethod: PaymentMethod, 
    note: string
  ): Order => {
    const orders = getStoredOrders();
    
    const newOrder: Order = {
      id: `GD${Math.floor(Math.random() * 10000)}`, // ID ngẫu nhiên: GD1234
      userId,
      customer,
      cart,
      slotId,
      total,
      shippingFee,
      paymentMethod,
      note,
      createdAt: new Date().toISOString(),
      status: 'pending',
      statusLogs: [
        { status: 'pending', time: new Date().toISOString() }
      ]
    };

    orders.unshift(newOrder); // Thêm vào đầu danh sách
    saveOrders(orders);
    return newOrder;
  },

  // 2. Lấy thông tin đơn hàng theo ID (Polling status)
  getOrderById: (orderId: string): Order | undefined => {
    const orders = getStoredOrders();
    return orders.find(o => o.id === orderId);
  },

  // 3. Lấy tất cả đơn hàng (Cho Admin Dashboard)
  getAllOrders: (): Order[] => {
    return getStoredOrders();
  },

  // 4. Lấy đơn hàng theo User ID (Cho Khách xem lịch sử)
  getOrdersByUserId: (userId: string): Order[] => {
    const orders = getStoredOrders();
    // Trả về đơn của user, sắp xếp mới nhất trước
    return orders
      .filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  // 5. Cập nhật trạng thái đơn (Admin gọi)
  updateOrderStatus: (orderId: string, newStatus: Order['status']): Order | null => {
    const orders = getStoredOrders();
    const orderIndex = orders.findIndex(o => o.id === orderId);
    
    if (orderIndex === -1) return null;

    const updatedOrder = {
      ...orders[orderIndex],
      status: newStatus,
      statusLogs: [
        ...orders[orderIndex].statusLogs,
        { status: newStatus, time: new Date().toISOString() }
      ]
    };

    orders[orderIndex] = updatedOrder;
    saveOrders(orders);
    return updatedOrder;
  }
};

// Helper để map trạng thái sang text hiển thị
export const getStatusLabel = (status: string) => {
  switch (status) {
    case 'pending': return { label: 'Chờ thanh toán', color: 'text-orange-600 bg-orange-100' };
    case 'paid': return { label: 'Chờ duyệt', color: 'text-blue-600 bg-blue-100' };
    case 'confirmed': return { label: 'Đã xác nhận', color: 'text-teal-600 bg-teal-100' };
    case 'cooking': return { label: 'Đang làm món', color: 'text-yellow-600 bg-yellow-100' };
    case 'picking': return { label: 'Tài xế lấy hàng', color: 'text-purple-600 bg-purple-100' };
    case 'hub': return { label: 'Đã về Hub', color: 'text-indigo-600 bg-indigo-100' };
    case 'delivering': return { label: 'Đang giao', color: 'text-pink-600 bg-pink-100' };
    case 'completed': return { label: 'Hoàn tất', color: 'text-green-600 bg-green-100' };
    case 'cancelled': return { label: 'Đã hủy', color: 'text-red-600 bg-red-100' };
    default: return { label: status, color: 'text-gray-600' };
  }
};
