import React, { useState, useMemo, useEffect } from 'react';
import { HashRouter } from 'react-router-dom';
import { ShoppingBag, Search, Star, Clock, MapPin, Users, ArrowLeft, Plus, Minus, Trash2, CheckCircle, CreditCard, Banknote, Wallet, FileText, AlertTriangle, XCircle, Home, LogOut, User as UserIcon, PenLine, ClipboardList, ChevronRight, Copy, QrCode, Utensils, ShieldCheck, Smartphone, Layers } from 'lucide-react';
import { Restaurant, MenuItem, CartItem, PageView, DeliverySlot, PaymentMethod, OrderStatusStep, Order, User } from './types';
import { AIAssistant } from './components/AIAssistant';
import { DeliveryTimeline } from './components/DeliveryTimeline';
import { CountdownTimer } from './components/CountdownTimer';
import { orderService, getStatusLabel } from './services/orderService';
import { authService } from './services/authService';
import { configService } from './services/configService';
import { restaurantService } from './services/restaurantService';
import { slotService } from './services/slotService';
import { AdminDashboard } from './components/AdminDashboard';
import { Auth } from './components/Auth';

const Badge = ({ children, color = 'bg-red-500' }: { children?: React.ReactNode, color?: string }) => (
  <span className={`${color} text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold absolute -top-2 -right-2 border-2 border-white`}>
    {children}
  </span>
);

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(authService.getCurrentUser());
  const [view, setView] = useState<PageView>(currentUser ? (currentUser.role === 'admin' ? PageView.ADMIN_DASHBOARD : PageView.HOME) : PageView.AUTH);
  
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Default to empty string to show ALL restaurants initially
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('BANK');
  
  const [customerInfo, setCustomerInfo] = useState({
    name: currentUser?.fullName || '',
    phone: currentUser?.phone || '',
    building: currentUser?.building || ''
  });

  // Fetch data
  useEffect(() => {
    const fetchData = () => {
        setRestaurants(restaurantService.getAll());
        setAllOrders(orderService.getAllOrders());
        const allSlots = slotService.getAll();
        setSlots(allSlots);
        
        // REMOVED: Auto select first slot logic to satisfy "Show all restaurants when no slot selected"
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (currentUser) {
      setCustomerInfo({
        name: currentUser.fullName,
        phone: currentUser.phone,
        building: currentUser.building || ''
      });
    }
  }, [currentUser]);
  
  const [globalNote, setGlobalNote] = useState('');
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  useEffect(() => {
    let interval: any;
    if (view === PageView.ORDER_STATUS && currentOrderId) {
      const checkStatus = () => {
        const updatedOrder = orderService.getOrderById(currentOrderId);
        if (updatedOrder) setActiveOrder(updatedOrder);
      };
      checkStatus();
      interval = setInterval(checkStatus, 3000);
    }
    return () => clearInterval(interval);
  }, [view, currentOrderId]);

  // Use explicit slots logic
  // Fallback to first slot for calculation purposes if no slot is selected
  const activeSlot = useMemo(() => 
    slots.find(s => s.id === selectedSlotId) || slots[0] || { id: 'dummy', label: 'Loading', time: '', cutoffTime: '', baseShipping: 0, discountedShipping: 0, currentUsers: 0 }
  , [selectedSlotId, slots]);

  const handleSlotExpire = () => { console.log("Slot expired"); };

  const cartMainCount = useMemo(() => cart.filter(i => i.type === 'main').reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSideCount = useMemo(() => cart.filter(i => i.type === 'side').reduce((sum, i) => sum + i.quantity, 0), [cart]);
  
  const shippingMultiplier = useMemo(() => {
    if (cart.length === 0) return 1;
    const config = configService.getConfig();
    const maxMain = config.maxMainPerFee || 3;
    const maxSide = config.maxSidePerFee || 5;
    const mainFactor = Math.ceil(cartMainCount / maxMain);
    const sideFactor = Math.ceil(cartSideCount / maxSide);
    return Math.max(1, Math.max(mainFactor, sideFactor));
  }, [cartMainCount, cartSideCount]); 

  const privateShippingFee = useMemo(() => {
    if (cart.length > 0) {
      const restaurantId = cart[0].restaurantId;
      const restaurant = restaurants.find(r => r.id === restaurantId);
      if (restaurant) {
          const normalized = restaurant.distance.replace(',', '.');
          const match = normalized.match(/[\d.]+/);
          if (match) {
             const distVal = parseFloat(match[0]);
             if (!isNaN(distVal)) return distVal * 5000;
          }
      }
    }
    return 0; 
  }, [cart, restaurants]);

  const baseGomDonFee = useMemo(() => {
    if (cart.length > 0) {
      const restaurantId = cart[0].restaurantId;
      const adminSetFee = configService.getRestaurantGomDonFee(restaurantId);
      if (adminSetFee !== undefined && adminSetFee !== null && adminSetFee !== 0) return adminSetFee;
    }
    return activeSlot.discountedShipping;
  }, [cart, activeSlot]);

  const finalShippingFee = useMemo(() => baseGomDonFee * shippingMultiplier, [baseGomDonFee, shippingMultiplier]);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + (item.price * item.quantity), 0), [cart]);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter(r => {
      if (r.isVisible === false) return false;
      
      const matchesSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            r.category.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      const isLegacyAll = !r.allowedSlots;
      const isExplicitlyClosed = r.allowedSlots && r.allowedSlots.length === 0;

      if (isExplicitlyClosed) return false;

      // New Logic: If no slot selected (selectedSlotId === ''), show ALL restaurants that are not explicitly closed
      if (selectedSlotId === '') return true;

      if (!isLegacyAll) {
         if (!r.allowedSlots!.includes(selectedSlotId)) {
             return false;
         }
      }

      return true;
    });
  }, [restaurants, searchTerm, selectedSlotId]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') setView(PageView.ADMIN_DASHBOARD);
    else setView(PageView.HOME);
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setView(PageView.AUTH);
    setCart([]);
  };

  const handleBackNavigation = () => {
    if (view === PageView.CHECKOUT && selectedRestaurant) {
      setView(PageView.RESTAURANT_DETAIL);
    } else if (view === PageView.PAYMENT_QR) {
      setView(PageView.CHECKOUT); 
    } else if (view === PageView.CUSTOMER_ORDERS) {
      setView(PageView.HOME);
    } else if (view === PageView.ORDER_STATUS) {
       if (currentUser?.role === 'customer') setView(PageView.CUSTOMER_ORDERS);
       else setView(PageView.HOME);
    } else {
      setView(PageView.HOME);
    }
  };

  const handleSelectRestaurant = (restaurant: Restaurant) => {
    if (cart.length > 0 && cart[0].restaurantId !== restaurant.id) {
      setCart([]); setGlobalNote('');
    }
    setSelectedRestaurant(restaurant);
    setView(PageView.RESTAURANT_DETAIL);
  };

  const addToCart = (item: MenuItem, restaurantId: string, note: string = '') => {
    // If no slot is selected, force select the first active slot just for data consistency
    // but the user might want to choose later. For now, let's auto-pick if empty to ensure pricing works.
    if (selectedSlotId === '' && slots.length > 0) {
        const valid = slots.find(s => s.status === 'open');
        if(valid) setSelectedSlotId(valid.id);
    }

    setCart(prev => {
      const existingItemIndex = prev.findIndex(i => i.id === item.id && (i.note || '') === note);
      if (existingItemIndex > -1) {
        const newCart = [...prev];
        newCart[existingItemIndex].quantity += 1;
        return newCart;
      }
      return [...prev, { ...item, cartItemId: `${item.id}-${Date.now()}-${Math.random()}`, restaurantId, quantity: 1, note }];
    });
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCart(prev => prev.map(item => item.cartItemId === cartItemId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item).filter(item => item.quantity > 0));
  };

  const updateItemNote = (cartItemId: string, note: string) => {
    setCart(prev => prev.map(item => item.cartItemId === cartItemId ? { ...item, note } : item));
  };

  const handlePromptNoteAndAdd = (item: MenuItem, restaurantId: string) => {
    const note = window.prompt(`Thêm ghi chú cho món ${item.name}:`, "");
    if (note !== null) addToCart(item, restaurantId, note);
  };

  const handleCheckout = () => {
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.building) {
      alert("Vui lòng điền đầy đủ thông tin nhận hàng");
      return;
    }
    // Ensure slot is selected
    const finalSlotId = selectedSlotId || activeSlot.id;
    
    const newOrder = orderService.createOrder(currentUser?.id || 'guest', customerInfo, cart, finalSlotId, cartTotal, finalShippingFee, paymentMethod, globalNote);
    setCurrentOrderId(newOrder.id);
    setActiveOrder(newOrder);
    setCart([]);
    setView(PageView.PAYMENT_QR);
  };
  
  const handlePaymentCompleted = () => { 
      if (activeOrder) {
          orderService.updateOrderStatus(activeOrder.id, 'paid');
      }
      setView(PageView.ORDER_STATUS); 
  };
  
  const handleCancelOrder = () => {
    if (!currentOrderId) return;
    if (window.confirm("Bạn có chắc chắn muốn hủy đơn?")) {
      orderService.updateOrderStatus(currentOrderId, 'cancelled');
      const updated = orderService.getOrderById(currentOrderId);
      if (updated) setActiveOrder(updated);
    }
  };

  const handleViewOrderHistory = () => { setView(PageView.CUSTOMER_ORDERS); };

  const renderHeader = () => {
    if (view === PageView.AUTH) return null;
    if (view === PageView.ADMIN_DASHBOARD) {
        return (
            <header className="sticky top-0 z-40 bg-slate-900 shadow-md text-white">
                <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-primary p-1.5 rounded-lg"><ShieldCheck size={20} className="text-white"/></div>
                        <div><h1 className="text-lg font-bold tracking-tight">GomDon <span className="text-primary font-extrabold">ADMIN</span></h1><p className="text-[10px] text-gray-400 uppercase tracking-widest">Portal Quản trị</p></div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setView(PageView.HOME)} className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1.5 rounded-full transition-colors">Xem App</button>
                        <button onClick={handleLogout} className="text-red-400 hover:text-red-300"><LogOut size={20}/></button>
                    </div>
                </div>
            </header>
        );
    }
    return (
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-2">
          {view === PageView.HOME ? (
            <div className="flex flex-col shrink-0 mr-2">
              <h1 className="text-xl font-extrabold text-primary flex items-center gap-1">GomDon <span className="text-black font-normal text-sm ml-1">Food</span></h1>
              <span className="text-xs text-gray-500 flex items-center gap-1"><MapPin size={10} /> Vinhomes Grand Park</span>
            </div>
          ) : (
            <>
              <button onClick={handleBackNavigation} className="p-2 -ml-2 hover:bg-gray-100 rounded-full shrink-0"><ArrowLeft size={24} className="text-gray-700" /></button>
              {view === PageView.CUSTOMER_ORDERS ? <h1 className="text-lg font-bold text-gray-800 flex-1">Đơn của tôi</h1> : (view === PageView.PAYMENT_QR ? <h1 className="text-lg font-bold text-gray-800 flex-1">Thanh toán</h1> : (view === PageView.ORDER_STATUS ? <h1 className="text-lg font-bold text-gray-800 flex-1 text-center">Đơn #{currentOrderId}</h1> : <div className="flex-1"></div>))}
            </>
          )}
          {view === PageView.HOME && (
            <div className="flex-1 relative">
               <input type="text" placeholder="Tìm món..." className="w-full bg-gray-100 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
               <Search className="absolute left-2.5 top-2.5 text-gray-400" size={16} />
            </div>
          )}
          <div className="flex items-center gap-1 shrink-0 ml-auto">
            <div className="relative group">
               <button className="p-2 hover:bg-gray-100 rounded-full text-gray-700"><UserIcon size={22} /></button>
               <div className="absolute right-0 top-10 bg-white shadow-lg rounded-lg p-2 hidden group-hover:block w-40 border border-gray-100 z-50">
                  <div className="text-xs font-bold px-2 py-1 truncate border-b border-gray-100 mb-1 pb-2">{currentUser?.fullName}</div>
                  {currentUser?.role === 'customer' && <button onClick={handleViewOrderHistory} className="w-full text-left text-xs text-gray-700 px-2 py-2 hover:bg-gray-50 rounded flex items-center gap-2"><ClipboardList size={14}/> Lịch sử đơn hàng</button>}
                  {currentUser?.role === 'admin' && <button onClick={() => setView(PageView.ADMIN_DASHBOARD)} className="w-full text-left text-xs text-blue-600 px-2 py-2 hover:bg-blue-50 rounded flex items-center gap-2 border-t border-gray-100 mt-1"><ShieldCheck size={14}/> Vào trang Admin</button>}
                  <button onClick={handleLogout} className="w-full text-left text-xs text-red-500 px-2 py-2 hover:bg-red-50 rounded flex items-center gap-2 mt-1"><LogOut size={14}/> Đăng xuất</button>
               </div>
            </div>
            {view !== PageView.ORDER_STATUS && view !== PageView.CUSTOMER_ORDERS && view !== PageView.PAYMENT_QR && (
              <button onClick={() => cart.length > 0 && setView(PageView.CHECKOUT)} className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"><ShoppingBag className={`text-gray-700 ${cart.length > 0 ? 'text-primary' : ''}`} size={24} />{cartCount > 0 && <Badge>{cartCount}</Badge>}</button>
            )}
          </div>
        </div>
      </header>
    );
  };

  const renderHome = () => (
    <div className="pb-20">
      {/* Updated: Reverted to Orange Gradient Theme based on user request */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4 pb-6 mb-4 shadow-md">
        <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            Chọn khung giờ Gom
        </h2>
        
        <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-hide snap-x">
           {slots.filter(s => {
              if (s.status === 'closed') return false;
              if (!s.isTomorrow) {
                  const now = new Date();
                  const [h, m] = s.cutoffTime.split(':').map(Number);
                  const cutoff = new Date();
                  cutoff.setHours(h, m, 0, 0);
                  if (now > cutoff) return false;
              }
              return true;
           }).map(slot => {
            const realUserCount = allOrders.filter(o => o.slotId === slot.id && o.status !== 'cancelled').length;
            const isSelected = selectedSlotId === slot.id;

            return (
              <div 
                  key={slot.id} 
                  onClick={() => setSelectedSlotId(isSelected ? '' : slot.id)} 
                  className={`
                    shrink-0 w-28 h-auto rounded-xl p-3 cursor-pointer transition-all duration-200 
                    flex flex-col items-center justify-center text-center relative snap-start shadow-sm
                    ${isSelected 
                        ? 'bg-white ring-2 ring-yellow-400 transform scale-105 z-10' 
                        : 'bg-white opacity-95 hover:opacity-100'
                    }
                  `}
              >
                <div className="text-[10px] font-bold text-gray-500 uppercase leading-tight mb-1">{slot.label}</div>
                <div className="text-xl font-extrabold text-red-500 mb-1">{slot.time}</div>
                
                <div className="my-1 w-full flex justify-center scale-90">
                    <CountdownTimer 
                        targetTimeStr={slot.cutoffTime} 
                        isTomorrow={slot.isTomorrow} 
                        onExpire={handleSlotExpire} 
                    />
                </div>
                
                <div className="text-[10px] font-medium flex items-center gap-1 mt-auto text-gray-400">
                    <Users size={12} /> {realUserCount}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="px-4 max-w-md mx-auto">
        <h3 className="font-bold text-lg mb-3 text-gray-800 flex items-center justify-between">
            {selectedSlotId ? (
                <span className="text-orange-600 flex items-center gap-1">Quán Ngon <ChevronRight size={16}/> {activeSlot.label}</span>
            ) : (
                <span>Tất cả Quán Ngon Đang Mở</span>
            )}
        </h3>
        
        <div className="grid grid-cols-1 gap-4">
          {filteredRestaurants.length === 0 ? <div className="text-center py-10 text-gray-400">Không tìm thấy quán nào phù hợp</div> : filteredRestaurants.map(restaurant => (
              <div key={restaurant.id} onClick={() => handleSelectRestaurant(restaurant)} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex cursor-pointer hover:shadow-md transition-shadow relative">
                <div className="w-28 h-28 relative bg-gray-100 overflow-hidden"><img src={restaurant.image} alt={restaurant.name} className="w-full h-full object-cover" style={{ objectPosition: restaurant.imagePosition || 'center center', transform: `scale(${restaurant.imageScale || 1})` }} /><div className="absolute bottom-0 left-0 bg-yellow-400 text-xs font-bold px-1.5 py-0.5 rounded-tr-md">{restaurant.rating} <Star size={10} className="inline -mt-0.5" fill="black" /></div></div>
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-gray-800 line-clamp-1">{restaurant.name}</h4>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1 flex items-center gap-1"><MapPin size={10} className="inline" /> {restaurant.address}</p>
                    <div className="flex items-center gap-2 mt-1">
                       <p className="text-xs text-gray-400">{restaurant.category} • {restaurant.distance}</p>
                       {(restaurant.openingTime && restaurant.closingTime) && (
                         <div className="text-[10px] bg-green-50 text-green-700 px-1.5 py-0.5 rounded border border-green-100 font-medium">
                            {restaurant.openingTime} - {restaurant.closingTime}
                         </div>
                       )}
                    </div>
                  </div>
                  {configService.getRestaurantGomDonFee(restaurant.id) !== undefined && <div className="text-[10px] text-orange-600 font-bold bg-orange-50 inline-block px-1 rounded mt-1">Gom Đơn: {new Intl.NumberFormat('vi-VN').format(configService.getRestaurantGomDonFee(restaurant.id) || 0)}đ</div>}
                </div>
              </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderRestaurantDetail = () => {
    if (!selectedRestaurant) return null;
    const mainItems = selectedRestaurant.menu.filter(i => i.type === 'main');
    const sideItems = selectedRestaurant.menu.filter(i => i.type === 'side');
    const renderItemRow = (item: MenuItem) => {
      const totalQty = cart.filter(c => c.id === item.id).reduce((sum, c) => sum + c.quantity, 0);
      return (
        <div key={item.id} className="flex gap-3 border-b border-gray-100 pb-4 last:border-0 mb-4">
          <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-gray-100"><img src={item.image} className="w-full h-full object-cover" style={{ objectPosition: item.imagePosition || 'center center', transform: `scale(${item.imageScale || 1})` }} alt={item.name} /></div>
          <div className="flex-1 flex flex-col justify-between"><div><h4 className="font-medium text-gray-800">{item.name}</h4><p className="text-xs text-gray-500 line-clamp-2 my-1">{item.description}</p></div><div className="flex items-center justify-between mt-2"><span className="font-bold text-gray-900">{new Intl.NumberFormat('vi-VN').format(item.price)}đ</span><div className="flex items-center gap-2"><button onClick={(e) => { e.stopPropagation(); handlePromptNoteAndAdd(item, selectedRestaurant.id); }} className="w-8 h-8 flex items-center justify-center bg-gray-100 text-gray-600 rounded-full hover:bg-gray-200 transition-colors" title="Thêm có ghi chú"><PenLine size={14} /></button>{totalQty > 0 ? (<div className="flex items-center gap-3 bg-gray-50 rounded-lg p-1"><button onClick={(e) => { e.stopPropagation(); const lastItem = [...cart].reverse().find(c => c.id === item.id); if (lastItem) updateQuantity(lastItem.cartItemId, -1); }} className="w-6 h-6 flex items-center justify-center bg-white border border-gray-200 rounded text-primary shadow-sm"><Minus size={14} /></button><span className="font-bold text-sm min-w-[16px] text-center">{totalQty}</span><button onClick={(e) => { e.stopPropagation(); addToCart(item, selectedRestaurant.id); }} className="w-6 h-6 flex items-center justify-center bg-primary text-white rounded shadow-sm"><Plus size={14} /></button></div>) : (<button onClick={(e) => { e.stopPropagation(); addToCart(item, selectedRestaurant.id); }} className="bg-primary text-white p-1.5 rounded-full hover:bg-primary-dark shadow-sm"><Plus size={16} /></button>)}</div></div></div>
        </div>
      );
    };
    return (
      <div className="pb-24">
        <div className="relative h-48 bg-gray-800 overflow-hidden"><img src={selectedRestaurant.image} className="w-full h-full object-cover opacity-80" style={{ objectPosition: selectedRestaurant.imagePosition || 'center center', transform: `scale(${selectedRestaurant.imageScale || 1})` }} alt="Cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
           <div className="absolute bottom-4 left-4 text-white">
             <h2 className="text-2xl font-bold">{selectedRestaurant.name}</h2>
             <p className="text-sm opacity-90 flex items-center gap-1"><MapPin size={12} /> {selectedRestaurant.address}</p>
             {(selectedRestaurant.openingTime && selectedRestaurant.closingTime) && (
                 <div className="mt-1 flex items-center gap-1 text-xs opacity-90 bg-black/20 px-2 py-1 rounded w-fit">
                    <Clock size={12} /> {selectedRestaurant.openingTime} - {selectedRestaurant.closingTime}
                 </div>
             )}
           </div>
        </div>
        <div className="px-4 py-4 max-w-md mx-auto">{mainItems.length > 0 && <><h3 className="font-bold text-lg text-gray-800 mb-3 border-l-4 border-primary pl-2">Món Chính</h3><div className="mb-6">{mainItems.map(renderItemRow)}</div></>}{sideItems.length > 0 && <><h3 className="font-bold text-lg text-gray-800 mb-3 border-l-4 border-orange-300 pl-2">Món Phụ / Nước</h3><div className="mb-6">{sideItems.map(renderItemRow)}</div></>}</div>
      </div>
    );
  };
// ... rest of App.tsx (renderCheckout, renderPaymentQR, etc.) remains unchanged
  const renderCheckout = () => {
    // Read the latest config to see what is enabled
    const config = configService.getConfig();
    const { bank, momo, zalopay } = config.paymentConfig;

    return (
    <div className="px-4 py-6 max-w-md mx-auto pb-32">
      <h2 className="text-xl font-bold mb-4">Xác nhận đơn hàng</h2>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4">
        <h3 className="font-bold text-sm text-gray-700 mb-3 flex items-center gap-2"><Users size={16} /> Thông tin nhận hàng</h3>
        <div className="space-y-3"><input type="text" placeholder="Tên" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm" value={customerInfo.name} onChange={e => setCustomerInfo({...customerInfo, name: e.target.value})} /><input type="tel" placeholder="SĐT" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm" value={customerInfo.phone} onChange={e => setCustomerInfo({...customerInfo, phone: e.target.value})} /><input type="text" placeholder="Tòa nhà" className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm" value={customerInfo.building} onChange={e => setCustomerInfo({...customerInfo, building: e.target.value})} /></div>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4 space-y-4">
        {cart.map(item => (
          <div key={item.cartItemId}>
             <div className="flex justify-between items-center mb-2"><div className="flex items-center gap-2"><span className={`text-[10px] px-1 rounded border ${item.type === 'main' ? 'border-primary text-primary' : 'border-gray-400 text-gray-500'}`}>{item.type === 'main' ? 'CHÍNH' : 'PHỤ'}</span><span className="font-bold text-sm">x{item.quantity}</span><div><p className="text-sm font-medium text-gray-800">{item.name}</p><p className="text-xs text-gray-500">{new Intl.NumberFormat('vi-VN').format(item.price)}đ</p></div></div><div className="flex items-center gap-2"><button onClick={() => updateQuantity(item.cartItemId, -1)} className="p-1 bg-gray-100 rounded text-gray-600"><Minus size={14}/></button><button onClick={() => updateQuantity(item.cartItemId, 1)} className="p-1 bg-gray-100 rounded text-gray-600"><Plus size={14}/></button></div></div>
             <div className="flex items-center gap-2 ml-8"><FileText size={14} className="text-gray-400" /><input type="text" className="flex-1 bg-gray-50 border-b border-gray-200 text-xs py-1 px-2 focus:outline-none focus:border-primary placeholder-gray-400" placeholder="Ghi chú món..." value={item.note || ''} onChange={(e) => updateItemNote(item.cartItemId, e.target.value)} /></div>
          </div>
        ))}
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4">
        <h3 className="font-bold text-sm text-gray-700 mb-3">Phương thức thanh toán</h3>
        <div className="space-y-2">
           {bank.isEnabled && (
             <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${paymentMethod === 'BANK' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
               <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'BANK'} onChange={() => setPaymentMethod('BANK')} />
               <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white"><Banknote size={16}/></div>
               <span className="text-sm font-medium">Chuyển Khoản Ngân Hàng</span>
               {paymentMethod === 'BANK' && <CheckCircle size={16} className="ml-auto text-blue-600" />}
             </label>
           )}

           {momo.isEnabled && (
             <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${paymentMethod === 'MOMO' ? 'border-pink-500 bg-pink-50' : 'border-gray-200'}`}>
               <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'MOMO'} onChange={() => setPaymentMethod('MOMO')} />
               <div className="w-8 h-8 bg-pink-600 rounded flex items-center justify-center text-white"><Smartphone size={16}/></div>
               <span className="text-sm font-medium">Ví MoMo (Chuyển SĐT)</span>
               {paymentMethod === 'MOMO' && <CheckCircle size={16} className="ml-auto text-pink-600" />}
             </label>
           )}

           {zalopay.isEnabled && (
             <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${paymentMethod === 'ZALOPAY' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
               <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'ZALOPAY'} onChange={() => setPaymentMethod('ZALOPAY')} />
               <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center text-white"><span className="font-bold text-[8px]">Zalo</span></div>
               <span className="text-sm font-medium">ZaloPay</span>
               {paymentMethod === 'ZALOPAY' && <CheckCircle size={16} className="ml-auto text-blue-600" />}
             </label>
           )}

           {!bank.isEnabled && !momo.isEnabled && !zalopay.isEnabled && (
             <div className="text-center text-red-500 text-sm py-2">
                Admin chưa bật phương thức thanh toán nào.
             </div>
           )}
        </div>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="flex justify-between text-sm mb-2"><span className="text-gray-500">Tạm tính</span><span>{new Intl.NumberFormat('vi-VN').format(cartTotal)}đ</span></div>
        <div className="border-t border-gray-100 pt-2 mb-2"><div className="flex justify-between items-center text-sm mb-1"><div className="flex items-center gap-1"><span className="text-primary font-bold">Phí ship Gom Đơn {activeSlot.time}</span>{shippingMultiplier > 1 && (<span className="text-xs text-orange-600 font-normal">({new Intl.NumberFormat('vi-VN').format(baseGomDonFee)}đ x {shippingMultiplier})</span>)}</div><span className="text-primary font-bold">{new Intl.NumberFormat('vi-VN').format(finalShippingFee)}đ</span></div><div className="flex justify-between items-center text-xs text-gray-400"><span className="line-through decoration-gray-400">(Phí ship Riêng)</span><span className="line-through decoration-gray-400">({new Intl.NumberFormat('vi-VN').format(privateShippingFee)}đ)</span></div></div>
        {shippingMultiplier > 1 && (<div className="bg-orange-50 text-orange-700 text-xs p-2 rounded mb-2 border border-orange-100">⚠️ Phụ thu quá tải: <strong>x{shippingMultiplier}</strong> phí ship <br/>(Luật: {configService.getConfig().maxMainPerFee} chính, {configService.getConfig().maxSidePerFee} phụ / 1 suất).</div>)}
        <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between items-center"><span className="font-bold text-lg">Tổng thanh toán</span><span className="font-bold text-xl text-primary">{new Intl.NumberFormat('vi-VN').format(cartTotal + finalShippingFee)}đ</span></div>
      </div>
    </div>
  )};

  const renderPaymentQR = () => {
    if (!activeOrder) return null;
    const config = configService.getConfig();
    const bankInfo = config.paymentConfig.bank; 
    const totalAmount = activeOrder.total + activeOrder.shippingFee;
    const description = `${activeOrder.id}`;
    
    // Default QR is Bank
    let qrUrl = `https://img.vietqr.io/image/${bankInfo.bankId}-${bankInfo.accountNo}-compact2.jpg?amount=${totalAmount}&addInfo=${description}&accountName=${encodeURIComponent(bankInfo.accountName)}`;
    
    let instructions = "Quét mã QR để chuyển khoản";
    let showVietQR = true;

    // Custom UI for Momo/Zalo
    if (activeOrder.paymentMethod === 'MOMO') {
        showVietQR = false; // Usually personal momo doesn't have a standard API QR unless user uploads image. Let's just show info.
        instructions = "Chuyển tiền qua Ví Momo";
    }
    if (activeOrder.paymentMethod === 'ZALOPAY') {
        showVietQR = false;
        instructions = "Chuyển tiền qua ZaloPay";
    }

    return (
      <div className="px-4 py-6 max-w-md mx-auto pb-32 text-center">
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Thanh toán đơn hàng</h2>
          <p className="text-gray-500 text-sm mb-6">{instructions}</p>

          {showVietQR ? (
             <div className="bg-gray-50 p-4 rounded-xl mb-6 inline-block">
                <img src={qrUrl} alt="QR Code" className="w-64 h-64 object-contain mx-auto mix-blend-multiply" />
             </div>
          ) : (
             <div className="bg-pink-50 p-6 rounded-xl mb-6 flex flex-col items-center justify-center h-48 border-2 border-dashed border-pink-200">
                <Smartphone size={48} className={activeOrder.paymentMethod === 'MOMO' ? 'text-pink-500' : 'text-blue-500'} />
                <p className="mt-2 text-sm text-gray-600 font-bold">Chuyển thủ công</p>
             </div>
          )}

          <div className="space-y-3 text-left bg-gray-50 p-4 rounded-xl text-sm mb-6">
             {showVietQR ? (
                 <>
                    <div className="flex justify-between"><span className="text-gray-500">Ngân hàng:</span><span className="font-bold">{bankInfo.bankId}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Số tài khoản:</span><div className="flex items-center gap-2"><span className="font-bold">{bankInfo.accountNo}</span><Copy size={12} className="text-gray-400 cursor-pointer"/></div></div>
                    <div className="flex justify-between"><span className="text-gray-500">Chủ tài khoản:</span><span className="font-bold">{bankInfo.accountName}</span></div>
                 </>
             ) : (
                 // Wallet Info
                 <>
                    <div className="flex justify-between"><span className="text-gray-500">Ví:</span><span className="font-bold">{activeOrder.paymentMethod}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Số điện thoại:</span><div className="flex items-center gap-2"><span className="font-bold text-lg">{activeOrder.paymentMethod === 'MOMO' ? config.paymentConfig.momo.phoneNumber : config.paymentConfig.zalopay.phoneNumber}</span><Copy size={12} className="text-gray-400 cursor-pointer"/></div></div>
                    <div className="flex justify-between"><span className="text-gray-500">Tên người nhận:</span><span className="font-bold">{activeOrder.paymentMethod === 'MOMO' ? config.paymentConfig.momo.accountName : config.paymentConfig.zalopay.accountName}</span></div>
                 </>
             )}
             
             <div className="flex justify-between border-t border-gray-200 pt-2 mt-2"><span className="text-gray-500">Số tiền:</span><span className="font-bold text-primary text-lg">{new Intl.NumberFormat('vi-VN').format(totalAmount)}đ</span></div>
             <div className="flex justify-between"><span className="text-gray-500">Nội dung CK:</span><span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{description}</span></div>
          </div>

          <div className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-50 p-3 rounded-lg text-left mb-6">
            <AlertTriangle size={16} className="shrink-0" />
            <span>Sau khi chuyển khoản thành công, vui lòng bấm nút xác nhận bên dưới. Admin sẽ kiểm tra và duyệt đơn của bạn.</span>
          </div>

          <button onClick={handlePaymentCompleted} className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-200 transition-all flex items-center justify-center gap-2">
            <CheckCircle size={20} /> TÔI ĐÃ CHUYỂN KHOẢN
          </button>
        </div>
      </div>
    );
  };

  const renderBottomBar = () => {
    if (view === PageView.CHECKOUT) {
      return (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 shadow-lg z-50">
          <div className="max-w-md mx-auto flex gap-3">
             <div className="flex-1"><p className="text-xs text-gray-500">Tổng thanh toán</p><p className="font-bold text-primary text-lg">{new Intl.NumberFormat('vi-VN').format(cartTotal + finalShippingFee)}đ</p></div>
             <button onClick={handleCheckout} className="bg-primary text-white font-bold px-8 py-3 rounded-lg hover:bg-primary-dark transition-colors flex-1 shadow-orange-200 shadow-lg">Đặt Đơn</button>
          </div>
        </div>
      );
    }
    if (cart.length > 0 && view !== PageView.ORDER_STATUS && view !== PageView.ADMIN_DASHBOARD && view !== PageView.AUTH && view !== PageView.CUSTOMER_ORDERS && view !== PageView.PAYMENT_QR) {
      return (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-md mx-auto">
          <button onClick={() => setView(PageView.CHECKOUT)} className="w-full bg-primary text-white p-4 rounded-xl shadow-lg flex justify-between items-center animate-bounce-slight">
            <div className="flex flex-col text-left"><span className="font-bold flex items-center gap-1"><ShoppingBag size={18} fill="white" /> {cartCount} món</span><span className="text-xs opacity-90 pl-6">{selectedRestaurant?.name}</span></div>
            <div className="flex items-center gap-2 font-bold">{new Intl.NumberFormat('vi-VN').format(cartTotal)}đ <ArrowLeft size={16} className="rotate-180" /></div>
          </button>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-20 md:pb-0">
      {view === PageView.AUTH && <Auth onLoginSuccess={handleLoginSuccess} />}
      {view !== PageView.AUTH && (
        <>
          {renderHeader()}
          <main className="max-w-md mx-auto min-h-screen bg-white shadow-2xl overflow-hidden relative">
             {view === PageView.HOME && renderHome()}
             {view === PageView.RESTAURANT_DETAIL && renderRestaurantDetail()}
             {view === PageView.CHECKOUT && renderCheckout()}
             {view === PageView.PAYMENT_QR && renderPaymentQR()}
             {view === PageView.ORDER_STATUS && activeOrder && (<div className="p-4 pb-24"><DeliveryTimeline steps={activeOrder.statusLogs.map((log) => ({title: getStatusLabel(log.status).label, description: log.status === activeOrder.status ? 'Trạng thái hiện tại' : '', time: new Date(log.time).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}), completed: true, active: log.status === activeOrder.status}))} /></div>)}
             {view === PageView.ADMIN_DASHBOARD && <AdminDashboard />}
             {view === PageView.CUSTOMER_ORDERS && (
                <div className="p-4 space-y-4 pb-24">
                   {orderService.getOrdersByUserId(currentUser?.id || '').length === 0 ? (
                        <div className="text-center text-gray-400 py-10 flex flex-col items-center"><ClipboardList size={48} className="mb-2 opacity-50"/><p>Bạn chưa có đơn hàng nào</p></div>
                   ) : (
                        orderService.getOrdersByUserId(currentUser?.id || '').map(order => (
                            <div key={order.id} 
                                 onClick={() => { 
                                     setCurrentOrderId(order.id); 
                                     setActiveOrder(order); 
                                     // If pending, go to Payment QR, otherwise go to Status
                                     if(order.status === 'pending') {
                                         setView(PageView.PAYMENT_QR);
                                     } else {
                                         setView(PageView.ORDER_STATUS); 
                                     }
                                 }} 
                                 className={`bg-white p-4 rounded-xl border shadow-sm cursor-pointer transition-colors ${order.status === 'pending' ? 'border-orange-200 bg-orange-50 hover:bg-orange-100' : 'border-gray-200 hover:border-primary'}`}
                            >
                                <div className="flex justify-between items-center mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-gray-800">#{order.id}</span>
                                        {order.status === 'completed' && <CheckCircle size={14} className="text-green-500"/>}
                                    </div>
                                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getStatusLabel(order.status).color}`}>{getStatusLabel(order.status).label}</span>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div className="text-xs text-gray-500 flex items-center gap-1"><Clock size={12}/> {new Date(order.createdAt).toLocaleString('vi-VN')}</div>
                                    <div className="font-bold text-primary">{new Intl.NumberFormat('vi-VN').format(order.total + order.shippingFee)}đ</div>
                                </div>
                                {order.status === 'pending' && <div className="mt-2 text-center bg-orange-500 text-white text-xs font-bold py-1.5 rounded">Thanh toán ngay</div>}
                                {order.status === 'paid' && <div className="mt-2 text-center bg-blue-50 text-blue-600 text-xs font-bold py-1.5 rounded">Chờ duyệt</div>}
                            </div>
                        ))
                   )}
                </div>
             )}
          </main>
          {renderBottomBar()}
          {currentUser?.role === 'customer' && view !== PageView.ADMIN_DASHBOARD && (<AIAssistant cart={cart} />)}
        </>
      )}
    </div>
  );
}