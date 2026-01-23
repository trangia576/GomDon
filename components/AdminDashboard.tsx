
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { orderService, getStatusLabel } from '../services/orderService';
import { configService } from '../services/configService';
import { restaurantService } from '../services/restaurantService';
import { slotService } from '../services/slotService';
import { Order, SystemConfig, Restaurant, MenuItem, DeliverySlot } from '../types';
import { RefreshCw, Clock, MapPin, Phone, Settings, Filter, DollarSign, Save, CreditCard, Store, Plus, Trash2, Edit2, X, Upload, Camera, ZoomIn, Eye, EyeOff, Smartphone, ToggleLeft, ToggleRight, ArrowUp01, CalendarClock, List, Grid, GripVertical, CheckCircle, AlertCircle, Image as ImageIcon, MoveHorizontal, MoveVertical, ArrowUp, ArrowDown } from 'lucide-react';

const inputStyle = "w-full bg-white border border-gray-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow";

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'orders' | 'warehouse' | 'slots' | 'settings'>('orders');
  
  // Data State
  const [orders, setOrders] = useState<Order[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [config, setConfig] = useState<SystemConfig>(configService.getConfig());
  
  // Warehouse & Ordering State
  const [restaurantViewMode, setRestaurantViewMode] = useState<'list' | 'sort'>('list');
  const [sortSlotFilter, setSortSlotFilter] = useState<string>('all');
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);

  // Slots Management State
  const [editingSlot, setEditingSlot] = useState<DeliverySlot | null>(null);

  // General Filter State
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterSlotOrder, setFilterSlotOrder] = useState<string>('all'); 
  const [shippingMap, setShippingMap] = useState<Record<string, number>>(configService.getRestaurantShippingMap());
  const [activePaymentTab, setActivePaymentTab] = useState<'bank' | 'momo' | 'zalopay'>('bank');

  // DnD State
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

  // Initial Load (Load everything including Config)
  useEffect(() => {
    setOrders(orderService.getAllOrders());
    setRestaurants(restaurantService.getAll());
    setSlots(slotService.getAll());
    setConfig(configService.getConfig());
    setShippingMap(configService.getRestaurantShippingMap());
  }, []);

  // Periodic Update (Only load Orders & Inventory to prevent overwriting Config while typing)
  useEffect(() => {
    const interval = setInterval(() => {
        setOrders(orderService.getAllOrders());
        // We can reload restaurants too, but careful if editing. 
        // For safety in this demo, we won't reload restaurants if editing one.
        if (!editingRestaurant) {
            setRestaurants(restaurantService.getAll());
        }
    }, 10000);
    return () => clearInterval(interval);
  }, [editingRestaurant]); // Re-create interval if editing state changes

  const handleManualRefresh = () => {
      setOrders(orderService.getAllOrders());
      setRestaurants(restaurantService.getAll());
      setSlots(slotService.getAll());
      // Do NOT reload config here to avoid losing unsaved changes
      alert("Đã làm mới dữ liệu đơn hàng và kho!");
  };

  const handleUpdateStatus = (orderId: string, status: Order['status']) => {
    orderService.updateOrderStatus(orderId, status);
    // Refresh orders immediately
    setOrders(orderService.getAllOrders());
  };

  const handleSaveSettings = () => {
    configService.saveConfig(config);
    Object.keys(shippingMap).forEach(id => {
       configService.setRestaurantShipping(id, shippingMap[id]);
    });
    alert('Đã lưu cấu hình thành công!');
  };

  // --- Restaurant Logic ---
  const handleSaveRestaurant = (data: Restaurant) => {
    restaurantService.save(data);
    setEditingRestaurant(null);
    setRestaurants(restaurantService.getAll());
  };

  const handleDeleteRestaurant = (id: string) => {
    if (window.confirm('Xóa vĩnh viễn quán này?')) {
      restaurantService.delete(id);
      setEditingRestaurant(null);
      setRestaurants(restaurantService.getAll());
    }
  };

  // --- Slot Logic ---
  const handleSaveSlot = (slot: DeliverySlot) => {
    const updatedSlot = { ...slot, time: slot.cutoffTime }; // Sync display time
    if (slots.find(s => s.id === slot.id)) {
      slotService.update(updatedSlot);
    } else {
      slotService.add(updatedSlot);
    }
    setEditingSlot(null);
    setSlots(slotService.getAll());
  };

  const handleDeleteSlot = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xóa khung giờ này?')) {
      slotService.delete(id);
      setSlots(slotService.getAll());
    }
  };

  // --- Drag and Drop Logic ---
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItemIndex(index);
    e.dataTransfer.effectAllowed = "move";
    // Set a transparent image or rely on browser default, but styling needs to change
    e.currentTarget.classList.add('opacity-50', 'border-primary', 'border-dashed');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedItemIndex(null);
    e.currentTarget.classList.remove('opacity-50', 'border-primary', 'border-dashed');
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault(); 
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number, currentList: Restaurant[]) => {
    e.preventDefault();
    if (draggedItemIndex === null || draggedItemIndex === dropIndex) return;

    const newList = [...currentList];
    const [draggedItem] = newList.splice(draggedItemIndex, 1);
    newList.splice(dropIndex, 0, draggedItem);

    saveSortedList(newList);
  };

  const moveItem = (index: number, direction: 'up' | 'down', currentList: Restaurant[]) => {
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= currentList.length) return;

      const newList = [...currentList];
      const temp = newList[index];
      newList[index] = newList[newIndex];
      newList[newIndex] = temp;
      
      saveSortedList(newList);
  };

  const saveSortedList = (sortedList: Restaurant[]) => {
      const updatedList = sortedList.map((res, idx) => ({ ...res, sortOrder: idx + 1 }));
      
      // Update local state + storage
      const allRes = [...restaurants];
      updatedList.forEach(updated => {
         const idx = allRes.findIndex(r => r.id === updated.id);
         if(idx > -1) allRes[idx] = updated;
      });
      
      setRestaurants(allRes); 
      restaurantService.updateAll(allRes); 
  };

  // --- Helpers ---
  const updatePaymentConfig = (type: 'bank' | 'momo' | 'zalopay', field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      paymentConfig: { ...prev.paymentConfig, [type]: { ...prev.paymentConfig[type], [field]: value } }
    }));
  };

  const filteredOrders = orders.filter(o => 
    (filterStatus === 'all' ? true : o.status === filterStatus) &&
    (filterSlotOrder === 'all' ? true : o.slotId === filterSlotOrder)
  );

  const restaurantsForSort = useMemo(() => {
    if (sortSlotFilter === 'all') return restaurants;
    return restaurants.filter(r => {
        if (!r.allowedSlots || r.allowedSlots.length === 0) return true;
        return r.allowedSlots.includes(sortSlotFilter);
    });
  }, [restaurants, sortSlotFilter]);

  return (
    <div className="pb-24 px-4 pt-4 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Admin Dashboard</h2>
          <button onClick={handleManualRefresh} className="p-2 bg-white rounded-full shadow-sm active:scale-95 border border-gray-200">
            <RefreshCw size={20} className="text-primary" />
          </button>
        </div>
        
        <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
          <div className="flex min-w-max gap-1">
             <TabButton active={activeTab === 'orders'} onClick={() => setActiveTab('orders')} icon={<List size={16}/>} label={`Đơn Hàng (${orders.length})`} />
             <TabButton active={activeTab === 'warehouse'} onClick={() => setActiveTab('warehouse')} icon={<Store size={16}/>} label="Quán Ăn (Kho)" />
             <TabButton active={activeTab === 'slots'} onClick={() => setActiveTab('slots')} icon={<Clock size={16}/>} label="Khung Giờ" />
             <TabButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings size={16}/>} label="Cấu Hình" />
          </div>
        </div>
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
             <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
               <select className="bg-white border border-gray-300 text-gray-700 text-xs rounded-full px-3 py-2 shadow-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                 <option value="all">Mọi trạng thái</option>
                 <option value="pending">Chờ thanh toán</option>
                 <option value="paid">Chờ duyệt</option>
                 <option value="confirmed">Đã xác nhận</option>
                 <option value="cooking">Đang làm món</option>
                 <option value="delivering">Đang giao</option>
                 <option value="completed">Hoàn tất</option>
                 <option value="cancelled">Đã hủy</option>
               </select>
               <select className="bg-white border border-gray-300 text-gray-700 text-xs rounded-full px-3 py-2 shadow-sm" value={filterSlotOrder} onChange={e => setFilterSlotOrder(e.target.value)}>
                 <option value="all">Mọi khung giờ</option>
                 {slots.map(slot => (<option key={slot.id} value={slot.id}>{slot.label}</option>))}
               </select>
            </div>
          </div>
          {filteredOrders.length === 0 && <div className="text-center text-gray-400 py-10">Không tìm thấy đơn hàng</div>}
          {filteredOrders.map(order => ( <OrderCard key={order.id} order={order} slots={slots} onStatusUpdate={handleUpdateStatus} /> ))}
        </div>
      )}

      {activeTab === 'warehouse' && (
        <div className="space-y-4">
            {!editingRestaurant ? (
              <>
                <div className="flex bg-gray-200 p-1 rounded-lg mb-4">
                   <button onClick={() => setRestaurantViewMode('list')} className={`flex-1 py-1.5 text-xs font-bold rounded ${restaurantViewMode === 'list' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}>Kho Quán (Thêm/Sửa)</button>
                   <button onClick={() => setRestaurantViewMode('sort')} className={`flex-1 py-1.5 text-xs font-bold rounded ${restaurantViewMode === 'sort' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}>Sắp Xếp</button>
                </div>

                {restaurantViewMode === 'list' && (
                  <>
                     <button onClick={() => setEditingRestaurant({id: `r${Date.now()}`, name: '', category: '', image: '', imagePosition: 'center center', imageScale: 1, rating: 5.0, distance: '0km', address: '', menu: [], isVisible: true, allowedSlots: []})} className="w-full bg-primary text-white font-bold p-3 rounded-xl flex items-center justify-center gap-2 shadow-sm hover:bg-primary-dark mb-4"><Plus size={20} /> Thêm Quán Mới</button>
                     <div className="grid grid-cols-1 gap-3">
                        {restaurants.map(res => (
                           <div key={res.id} onClick={() => setEditingRestaurant(res)} className={`bg-white p-3 rounded-xl border flex gap-3 cursor-pointer ${res.isVisible === false ? 'border-red-200 bg-red-50' : 'border-gray-200 hover:border-primary'}`}>
                               <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0 relative">
                                  {res.image ? <img src={res.image} className="w-full h-full object-cover" style={{ objectPosition: res.imagePosition || 'center center', transform: `scale(${res.imageScale || 1})` }} /> : <Store size={24} className="m-auto text-gray-400"/>}
                                  {res.isVisible === false && <div className="absolute inset-0 bg-black/30 flex items-center justify-center"><EyeOff size={20} className="text-white"/></div>}
                               </div>
                               <div className="flex-1 overflow-hidden">
                                  <h4 className="font-bold text-gray-800 truncate">{res.name}</h4>
                                  <div className="text-xs text-gray-500 flex items-center gap-1 mt-1"><MapPin size={10}/> {res.address}</div>
                                  <div className="text-xs text-gray-500 mt-0.5">{(!res.allowedSlots || res.allowedSlots.length === 0) ? <span className="text-blue-600 font-bold">Bán cả ngày</span> : <span className="text-orange-600">Bán theo slot</span>}</div>
                               </div>
                               <button onClick={(e) => {e.stopPropagation(); setEditingRestaurant(res)}} className="text-gray-400 hover:text-primary"><Edit2 size={18}/></button>
                           </div>
                        ))}
                     </div>
                  </>
                )}

                {restaurantViewMode === 'sort' && (
                   <>
                      <div className="mb-4">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Chọn khung giờ để sắp xếp:</label>
                        <select className="w-full p-2 rounded-lg border border-gray-300 bg-white text-sm" value={sortSlotFilter} onChange={e => setSortSlotFilter(e.target.value)}>
                            <option value="all">Xem tất cả (Mặc định)</option>
                            {slots.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                         {restaurantsForSort.map((res, index) => (
                            <div 
                              key={res.id} 
                              draggable 
                              onDragStart={(e) => handleDragStart(e, index)}
                              onDragEnd={handleDragEnd}
                              onDragOver={(e) => handleDragOver(e, index)}
                              onDrop={(e) => handleDrop(e, index, restaurantsForSort)}
                              className="bg-white p-2 rounded-lg border border-gray-200 flex items-center gap-3 active:cursor-grabbing hover:shadow-md transition-shadow group"
                            >
                                <div className="flex flex-col gap-1 items-center justify-center p-1 bg-gray-50 rounded">
                                   <button 
                                      onClick={() => moveItem(index, 'up', restaurantsForSort)}
                                      disabled={index === 0}
                                      className="text-gray-400 hover:text-primary disabled:text-gray-200"
                                   ><ArrowUp size={14}/></button>
                                   <div className="cursor-grab active:cursor-grabbing"><GripVertical size={16} className="text-gray-400"/></div>
                                   <button 
                                      onClick={() => moveItem(index, 'down', restaurantsForSort)}
                                      disabled={index === restaurantsForSort.length - 1}
                                      className="text-gray-400 hover:text-primary disabled:text-gray-200"
                                   ><ArrowDown size={14}/></button>
                                </div>

                                <div className="w-12 h-12 rounded overflow-hidden bg-gray-100 shrink-0"><img src={res.image} className="w-full h-full object-cover" style={{ objectPosition: res.imagePosition, transform: `scale(${res.imageScale})` }}/></div>
                                <div className="flex-1 font-medium text-sm text-gray-800">
                                   {res.name}
                                   <div className="text-[10px] text-gray-400 font-normal">Kéo thả hoặc bấm mũi tên</div>
                                </div>
                                <div className="text-xs font-bold bg-gray-100 px-2 py-1 rounded">#{index + 1}</div>
                            </div>
                         ))}
                         {restaurantsForSort.length === 0 && <div className="text-center text-gray-400 py-4">Không có quán nào trong khung giờ này</div>}
                      </div>
                   </>
                )}
              </>
            ) : (
              <RestaurantEditor 
                restaurant={editingRestaurant} 
                slots={slots}
                onSave={handleSaveRestaurant} 
                onDelete={handleDeleteRestaurant} 
                onCancel={() => setEditingRestaurant(null)} 
              />
            )}
        </div>
      )}

      {activeTab === 'slots' && (
        <div className="space-y-4">
          {!editingSlot ? (
            <>
              <button onClick={() => setEditingSlot({id: `s${Date.now()}`, label: '', time: '12:00', cutoffTime: '11:00', currentUsers: 0, baseShipping: 20000, discountedShipping: 0, status: 'open', isTomorrow: false})} className="w-full bg-primary text-white font-bold p-3 rounded-xl flex items-center justify-center gap-2 shadow-sm hover:bg-primary-dark mb-4"><Plus size={20} /> Thêm Khung Giờ</button>
              <div className="space-y-3">
                 {slots.map(slot => (
                   <div key={slot.id} onClick={() => setEditingSlot(slot)} className={`bg-white p-4 rounded-xl border flex justify-between items-center cursor-pointer ${slot.status === 'closed' ? 'border-gray-200 bg-gray-100 opacity-60' : 'border-blue-100 shadow-sm'}`}>
                      <div>
                         <h4 className="font-bold text-gray-800 flex items-center gap-2">
                            {slot.label} 
                            {slot.isTomorrow && <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">Ngày Mai</span>}
                         </h4>
                         <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                           <span className="text-red-500 font-bold">Chốt: {slot.cutoffTime}</span>
                         </div>
                      </div>
                      <div className="text-right">
                         <div className={`text-xs px-2 py-1 rounded font-bold ${slot.status !== 'closed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                           {slot.status !== 'closed' ? 'Đang Mở' : 'Đã Đóng'}
                         </div>
                      </div>
                   </div>
                 ))}
              </div>
            </>
          ) : (
            <SlotEditor slot={editingSlot} onSave={handleSaveSlot} onDelete={handleDeleteSlot} onCancel={() => setEditingSlot(null)} />
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6">
           <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
             <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-primary"><CreditCard size={20}/> Cấu Hình Thanh Toán</h3>
             <div className="flex border-b border-gray-200 mb-4">
              <button onClick={() => setActivePaymentTab('bank')} className={`flex-1 py-2 text-xs font-bold ${activePaymentTab === 'bank' ? 'text-primary border-b-2 border-primary' : 'text-gray-500'}`}>Ngân hàng</button>
              <button onClick={() => setActivePaymentTab('momo')} className={`flex-1 py-2 text-xs font-bold ${activePaymentTab === 'momo' ? 'text-primary border-b-2 border-primary' : 'text-gray-500'}`}>Momo</button>
              <button onClick={() => setActivePaymentTab('zalopay')} className={`flex-1 py-2 text-xs font-bold ${activePaymentTab === 'zalopay' ? 'text-primary border-b-2 border-primary' : 'text-gray-500'}`}>ZaloPay</button>
            </div>
            <div className="space-y-4">
               {activePaymentTab === 'bank' && <PaymentConfigPanel title="Ngân Hàng" config={config.paymentConfig.bank} onChange={(f, v) => updatePaymentConfig('bank', f, v)} />}
               {activePaymentTab === 'momo' && <PaymentConfigPanel title="Momo" config={config.paymentConfig.momo} onChange={(f, v) => updatePaymentConfig('momo', f, v)} isWallet />}
               {activePaymentTab === 'zalopay' && <PaymentConfigPanel title="ZaloPay" config={config.paymentConfig.zalopay} onChange={(f, v) => updatePaymentConfig('zalopay', f, v)} isWallet />}
            </div>
           </div>

           <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
             <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-primary"><DollarSign size={20}/> Phí Ship GOM ĐƠN Từng Quán</h3>
             <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200 max-h-60 overflow-y-auto">
               {restaurants.map(res => (
                 <div key={res.id} className="flex justify-between items-center bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <div className="text-sm font-medium text-gray-800 truncate max-w-[50%]">{res.name}</div>
                    <div className="flex items-center gap-2"><input type="number" className="bg-gray-50 border border-gray-300 rounded p-1.5 w-24 text-right text-sm font-medium" placeholder="Auto" value={shippingMap[res.id] || ''} onChange={e => setShippingMap({...shippingMap, [res.id]: Number(e.target.value)})} /><span className="text-xs text-gray-500 font-bold">đ</span></div>
                 </div>
               ))}
             </div>
          </div>

          <button onClick={handleSaveSettings} className="w-full bg-primary text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-primary-dark shadow-lg shadow-orange-200">
            <Save size={20} /> Lưu Cấu Hình
          </button>
        </div>
      )}
    </div>
  );
};

// ... Sub Components ...
const TabButton = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`flex items-center gap-2 px-4 py-3 text-sm font-bold whitespace-nowrap transition-colors border-b-2 ${active ? 'border-primary text-primary bg-orange-50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}>
    {icon} {label}
  </button>
);
const PaymentConfigPanel = ({ title, config, onChange, isWallet }: any) => (
  <>
    <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200">
       <span className="text-sm font-bold text-gray-700">Trạng thái</span>
       <button onClick={() => onChange('isEnabled', !config.isEnabled)} className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${config.isEnabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {config.isEnabled ? <><ToggleRight size={18}/> Đang Bật</> : <><ToggleLeft size={18}/> Đang Tắt</>}
       </button>
    </div>
    {isWallet && <div className="p-3 bg-blue-50 rounded border border-blue-100 text-blue-700 text-xs mb-2">Bật tính năng này để hiện tùy chọn {title} khi khách thanh toán.</div>}
    <div><label className="block text-sm font-medium text-gray-700 mb-1">{isWallet ? 'Số điện thoại' : 'Ngân hàng (Mã)'}</label><input type="text" className={inputStyle} value={isWallet ? config.phoneNumber : config.bankId} onChange={e => onChange(isWallet ? 'phoneNumber' : 'bankId', e.target.value)} /></div>
    { !isWallet && <div><label className="block text-sm font-medium text-gray-700 mb-1">Số tài khoản</label><input type="text" className={inputStyle} value={config.accountNo} onChange={e => onChange('accountNo', e.target.value)} /></div>}
    <div><label className="block text-sm font-medium text-gray-700 mb-1">{isWallet ? 'Tên chủ ví' : 'Tên chủ tài khoản'}</label><input type="text" className={inputStyle + " uppercase"} value={config.accountName} onChange={e => onChange('accountName', e.target.value.toUpperCase())} /></div>
  </>
);

const StatusButton = ({ current, target, label, onClick, isLast }: any) => {
    const isActive = current === target; 
    return (
        <button 
            onClick={onClick} 
            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold border ${isActive ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-200 hover:border-primary'} ${isLast ? '' : 'mr-1'}`}
        >
            {label}
        </button>
    )
};

const OrderCard = ({ order, slots, onStatusUpdate }: any) => {
  const statusInfo = getStatusLabel(order.status);
  const slot = slots.find((s: any) => s.id === order.slotId);
  
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
      <div className="flex justify-between items-start mb-3 border-b border-gray-100 pb-2">
        <div>
          <div className="font-bold text-lg text-gray-800 flex items-center gap-2">#{order.id} <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusInfo.color}`}>{statusInfo.label}</span></div>
          <div className="flex flex-col gap-1 mt-1">
            <div className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12}/> {new Date(order.createdAt).toLocaleTimeString('vi-VN')}</div>
            <div className="text-xs font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded w-fit">
                Slot: {slot?.label} ({slot?.cutoffTime})
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="font-bold text-primary">{new Intl.NumberFormat('vi-VN').format(order.total + order.shippingFee)}đ</div>
          <div className="text-xs text-gray-500">{order.paymentMethod}</div>
        </div>
      </div>
      <div className="mb-3 text-sm space-y-1">
        <div className="font-semibold text-gray-800">{order.customer.name}</div>
        <div className="flex items-center gap-2 text-gray-600"><Phone size={14}/> {order.customer.phone}</div>
        <div className="flex items-center gap-2 text-gray-600"><MapPin size={14}/> {order.customer.building}</div>
      </div>
      <div className="bg-blue-50/50 p-2 rounded-lg mb-4 text-sm border border-blue-100">
        {order.cart.map((item: any, idx: number) => (
          <div key={idx} className="flex justify-between mb-1 last:mb-0"><span>{item.quantity}x {item.name}</span><span className="text-gray-500">{new Intl.NumberFormat('vi-VN').format(item.price)}đ</span></div>
        ))}
        {order.note && <div className="mt-2 text-xs italic text-gray-500">Note: {order.note}</div>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {order.status === 'pending' || order.status === 'paid' ? (
          <>
             <button onClick={() => onStatusUpdate(order.id, 'cancelled')} className="py-2 rounded-lg border border-red-200 text-red-600 font-medium text-xs hover:bg-red-50">Hủy đơn</button>
             <button onClick={() => onStatusUpdate(order.id, 'confirmed')} className="py-2 rounded-lg bg-primary text-white font-medium text-xs hover:bg-primary-dark">Duyệt & Xác nhận</button>
          </>
        ) : (
          order.status !== 'completed' && order.status !== 'cancelled' && <div className="col-span-2 flex gap-2 overflow-x-auto pb-2 scrollbar-hide"><StatusButton current={order.status} target="cooking" label="Làm món" onClick={() => onStatusUpdate(order.id, 'cooking')} /><StatusButton current={order.status} target="picking" label="Lấy hàng" onClick={() => onStatusUpdate(order.id, 'picking')} /><StatusButton current={order.status} target="hub" label="Về Hub" onClick={() => onStatusUpdate(order.id, 'hub')} /><StatusButton current={order.status} target="delivering" label="Đi giao" onClick={() => onStatusUpdate(order.id, 'delivering')} /><StatusButton current={order.status} target="completed" label="Hoàn tất" onClick={() => onStatusUpdate(order.id, 'completed')} isLast /></div>
        )}
      </div>
    </div>
  );
};

const SlotEditor = ({ slot, onSave, onDelete, onCancel }: any) => {
    const [data, setData] = useState(slot);
    const update = (f: string, v: any) => setData({...data, [f]: v});
    return (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 relative">
             <div className="flex justify-between items-center mb-4"><h3 className="font-bold text-gray-800">Sửa Khung Giờ</h3><button onClick={onCancel}><X size={20} className="text-gray-500"/></button></div>
             <div className="space-y-3">
                <div><label className="block text-xs font-bold text-gray-700 mb-1">Tên hiển thị</label><input type="text" className={inputStyle} value={data.label} onChange={e => update('label', e.target.value)} placeholder="VD: Trưa Nay" /></div>
                <div><label className="block text-xs font-bold text-gray-700 mb-1">Giờ Chốt Đơn</label><input type="time" className={inputStyle} value={data.cutoffTime} onChange={e => update('cutoffTime', e.target.value)} /></div>
                <div className="flex items-center justify-between bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <span className="text-xs font-bold text-blue-800">Khung giờ ngày mai?</span>
                    <button onClick={() => update('isTomorrow', !data.isTomorrow)} className={`px-3 py-1 rounded text-xs font-bold ${data.isTomorrow ? 'bg-blue-600 text-white' : 'bg-white text-gray-500 border'}`}>
                        {data.isTomorrow ? 'Đúng (Mai)' : 'Không (Nay)'}
                    </button>
                </div>
                <div className="flex items-center gap-2 mt-2 border-t pt-2">
                    <button onClick={() => update('status', data.status === 'closed' ? 'open' : 'closed')} className={`text-xs px-3 py-2 rounded font-bold w-full ${data.status !== 'closed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {data.status !== 'closed' ? 'Đang Mở' : 'Đang Đóng'}
                    </button>
                </div>
             </div>
             <div className="flex gap-2 mt-4">
                 <button onClick={() => onDelete(data.id)} className="flex-1 bg-white border border-red-200 text-red-600 py-2 rounded-lg font-bold text-xs">Xóa</button>
                 <button onClick={() => onSave(data)} className="flex-[2] bg-primary text-white py-2 rounded-lg font-bold text-xs">Lưu</button>
             </div>
        </div>
    )
}

const RestaurantEditor = ({ restaurant, slots, onSave, onDelete, onCancel }: any) => {
    const [data, setData] = useState<Restaurant>(restaurant);
    const [activeTab, setActiveTab] = useState<'info' | 'menu'>('info');

    // Menu state
    const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

    const update = (f: keyof Restaurant, v: any) => setData(prev => ({ ...prev, [f]: v }));

    const handleSaveItem = (item: MenuItem) => {
        let newMenu = [...data.menu];
        const idx = newMenu.findIndex(i => i.id === item.id);
        if (idx > -1) newMenu[idx] = item;
        else newMenu.push(item);
        update('menu', newMenu);
        setEditingItem(null);
    };
    
    const handleDeleteItem = (id: string) => {
        if (window.confirm('Xóa món này?')) {
             update('menu', data.menu.filter(i => i.id !== id));
        }
    };

    const toggleSlot = (slotId: string) => {
        let current = data.allowedSlots || [];
        if (current.includes(slotId)) current = current.filter(id => id !== slotId);
        else current = [...current, slotId];
        update('allowedSlots', current);
    }

    return (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
             <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-gray-800 text-lg">
                    {data.id.startsWith('r') && data.name === '' ? 'Thêm Quán Mới' : `Sửa Quán: ${data.name}`}
                 </h3>
                 <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-full"><X size={20} className="text-gray-500"/></button>
             </div>

             <div className="flex gap-2 mb-4 border-b">
                 <button onClick={() => setActiveTab('info')} className={`px-4 py-2 text-sm font-bold border-b-2 ${activeTab === 'info' ? 'border-primary text-primary' : 'border-transparent text-gray-500'}`}>Thông tin chung</button>
                 <button onClick={() => setActiveTab('menu')} className={`px-4 py-2 text-sm font-bold border-b-2 ${activeTab === 'menu' ? 'border-primary text-primary' : 'border-transparent text-gray-500'}`}>Menu ({data.menu.length})</button>
             </div>

             {activeTab === 'info' && (
                 <div className="space-y-4">
                     <div className="grid grid-cols-2 gap-3">
                         <div><label className="block text-xs font-bold text-gray-700 mb-1">Tên Quán</label><input type="text" className={inputStyle} value={data.name} onChange={e => update('name', e.target.value)} /></div>
                         <div><label className="block text-xs font-bold text-gray-700 mb-1">Danh Mục</label><input type="text" className={inputStyle} value={data.category} onChange={e => update('category', e.target.value)} placeholder="Cơm, Trà sữa..." /></div>
                     </div>
                     <div><label className="block text-xs font-bold text-gray-700 mb-1">Địa chỉ</label><input type="text" className={inputStyle} value={data.address} onChange={e => update('address', e.target.value)} /></div>
                     
                     <div className="grid grid-cols-2 gap-3">
                         <div><label className="block text-xs font-bold text-gray-700 mb-1">Khoảng cách</label><input type="text" className={inputStyle} value={data.distance} onChange={e => update('distance', e.target.value)} placeholder="2.5km" /></div>
                         <div><label className="block text-xs font-bold text-gray-700 mb-1">Đánh giá (Sao)</label><input type="number" step="0.1" className={inputStyle} value={data.rating} onChange={e => update('rating', parseFloat(e.target.value))} /></div>
                     </div>

                     <div className="grid grid-cols-2 gap-3">
                         <div><label className="block text-xs font-bold text-gray-700 mb-1">Giờ Mở</label><input type="time" className={inputStyle} value={data.openingTime || ''} onChange={e => update('openingTime', e.target.value)} /></div>
                         <div><label className="block text-xs font-bold text-gray-700 mb-1">Giờ Đóng</label><input type="time" className={inputStyle} value={data.closingTime || ''} onChange={e => update('closingTime', e.target.value)} /></div>
                     </div>

                     <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                         <label className="block text-xs font-bold text-gray-700 mb-2">Khung Giờ Bán (Trống = Cả ngày)</label>
                         <div className="flex flex-wrap gap-2">
                             {slots.map((s: any) => {
                                 const isSelected = (data.allowedSlots || []).includes(s.id);
                                 return (
                                     <button key={s.id} onClick={() => toggleSlot(s.id)} className={`px-2 py-1 text-xs rounded border ${isSelected ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-300'}`}>
                                         {s.label}
                                     </button>
                                 )
                             })}
                         </div>
                     </div>

                     <ImagePicker 
                        imageUrl={data.image} 
                        imagePosition={data.imagePosition} 
                        imageScale={data.imageScale}
                        onImageChange={(v: string) => update('image', v)}
                        onPositionChange={(v: string) => update('imagePosition', v)}
                        onScaleChange={(v: number) => update('imageScale', v)}
                     />

                     <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200">
                        <span className="text-sm font-bold text-gray-700">Trạng thái quán</span>
                        <button onClick={() => update('isVisible', !data.isVisible)} className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${data.isVisible !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                           {data.isVisible !== false ? 'Đang Hiện' : 'Đang Ẩn'}
                        </button>
                     </div>
                 </div>
             )}

             {activeTab === 'menu' && (
                 <div className="space-y-4">
                     {!editingItem ? (
                         <>
                            <button onClick={() => setEditingItem({id: `m${Date.now()}`, name: '', price: 0, image: '', description: '', rating: 5, sold: 0, type: 'main'})} className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 font-bold hover:border-primary hover:text-primary flex items-center justify-center gap-2"><Plus size={16}/> Thêm Món</button>
                            <div className="space-y-2 max-h-[400px] overflow-y-auto">
                                {data.menu.map((item: any) => (
                                    <div key={item.id} className="flex gap-3 p-2 bg-gray-50 rounded-lg border border-gray-200">
                                        <div className="w-12 h-12 bg-white rounded overflow-hidden shrink-0"><img src={item.image} className="w-full h-full object-cover"/></div>
                                        <div className="flex-1 overflow-hidden">
                                            <div className="font-bold text-sm truncate">{item.name}</div>
                                            <div className="text-xs text-gray-500">{new Intl.NumberFormat('vi-VN').format(item.price)}đ • {item.type === 'main' ? 'Món Chính' : 'Món Phụ'}</div>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <button onClick={() => setEditingItem(item)} className="p-1 text-blue-500 bg-blue-50 rounded"><Edit2 size={14}/></button>
                                            <button onClick={() => handleDeleteItem(item.id)} className="p-1 text-red-500 bg-red-50 rounded"><Trash2 size={14}/></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                         </>
                     ) : (
                         <MenuItemEditor item={editingItem} onSave={handleSaveItem} onCancel={() => setEditingItem(null)} />
                     )}
                 </div>
             )}

             <div className="flex gap-2 mt-6 pt-4 border-t">
                 <button onClick={() => onDelete(data.id)} className="flex-1 bg-white border border-red-200 text-red-600 py-3 rounded-xl font-bold text-sm hover:bg-red-50">Xóa Quán</button>
                 <button onClick={() => onSave(data)} className="flex-[2] bg-primary text-white py-3 rounded-xl font-bold text-sm hover:bg-primary-dark shadow-lg shadow-orange-100">Lưu Thay Đổi</button>
             </div>
        </div>
    );
};

const MenuItemEditor = ({ item, onSave, onCancel }: any) => {
    const [data, setData] = useState(item);
    const update = (f: string, v: any) => setData({...data, [f]: v});

    return (
        <div className="bg-gray-100 p-3 rounded-lg border border-gray-200 space-y-3">
             <h4 className="font-bold text-gray-800 text-sm flex justify-between items-center">
                 {data.name ? 'Sửa món' : 'Thêm món mới'}
                 <button onClick={onCancel}><X size={16}/></button>
             </h4>
             <div><label className="block text-xs font-bold text-gray-600 mb-1">Tên món</label><input type="text" className={inputStyle} value={data.name} onChange={e => update('name', e.target.value)} /></div>
             <div className="grid grid-cols-2 gap-2">
                 <div><label className="block text-xs font-bold text-gray-600 mb-1">Giá</label><input type="number" className={inputStyle} value={data.price} onChange={e => update('price', Number(e.target.value))} /></div>
                 <div>
                     <label className="block text-xs font-bold text-gray-600 mb-1">Loại</label>
                     <select className={inputStyle} value={data.type} onChange={e => update('type', e.target.value)}>
                         <option value="main">Món Chính</option>
                         <option value="side">Món Phụ / Nước</option>
                     </select>
                 </div>
             </div>
             <div><label className="block text-xs font-bold text-gray-600 mb-1">Mô tả</label><input type="text" className={inputStyle} value={data.description} onChange={e => update('description', e.target.value)} /></div>
             
             {/* Updated to use ImagePicker for Menu Items as well */}
             <div className="bg-white p-2 rounded border border-gray-200">
                <ImagePicker 
                    imageUrl={data.image}
                    imagePosition={data.imagePosition}
                    imageScale={data.imageScale}
                    onImageChange={(v: string) => update('image', v)}
                    onPositionChange={(v: string) => update('imagePosition', v)}
                    onScaleChange={(v: number) => update('imageScale', v)}
                />
             </div>

             <div className="flex gap-2 mt-2">
                 <button onClick={() => onSave(data)} className="w-full bg-blue-600 text-white py-2 rounded font-bold text-xs">Lưu Món</button>
             </div>
        </div>
    )
}

const ImagePicker = ({ imageUrl, imagePosition, imageScale, onImageChange, onPositionChange, onScaleChange }: any) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Helper to parse "50% 50%" or "center center" to numbers
    const { x, y } = useMemo(() => {
        const pos = imagePosition || '50% 50%';
        const parts = pos.split(' ');
        
        const parseVal = (val: string) => {
            if (!val) return 50;
            if (val === 'left' || val === 'top') return 0;
            if (val === 'center') return 50;
            if (val === 'right' || val === 'bottom') return 100;
            if (val.includes('%')) return parseFloat(val);
            return 50;
        };

        return {
            x: parseVal(parts[0]),
            y: parseVal(parts[1] || parts[0]) // if only one value provided
        };
    }, [imagePosition]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                onImageChange(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleXChange = (newX: number) => {
        onPositionChange(`${newX}% ${y}%`);
    };

    const handleYChange = (newY: number) => {
        onPositionChange(`${x}% ${newY}%`);
    };

    return (
        <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
            {/* URL Input */}
            <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Hình ảnh (URL hoặc Tải lên)</label>
                <div className="flex gap-2">
                   <input type="text" className={inputStyle} value={imageUrl} onChange={(e) => onImageChange(e.target.value)} placeholder="https://..." />
                   <input 
                       type="file" 
                       ref={fileInputRef} 
                       onChange={handleFileSelect} 
                       className="hidden" 
                       accept="image/*"
                   />
                   <button 
                       onClick={() => fileInputRef.current?.click()} 
                       className="bg-white p-2 rounded border border-gray-300 hover:bg-gray-100 text-gray-600 shadow-sm transition-colors"
                       title="Tải ảnh lên"
                    >
                       <ImageIcon size={20}/>
                   </button>
                </div>
            </div>

            {/* Preview Box */}
            <div className="relative w-full h-48 bg-gray-200 rounded-lg overflow-hidden border-2 border-dashed border-gray-300 group">
                {imageUrl ? (
                    <img 
                        src={imageUrl} 
                        className="w-full h-full object-cover transition-all duration-100 ease-linear" 
                        style={{ 
                            objectPosition: `${x}% ${y}%`, 
                            transformOrigin: `${x}% ${y}%`, // Critical fix: This ensures zoom focuses on the selected position
                            transform: `scale(${imageScale || 1})` 
                        }} 
                        alt="Preview" 
                    />
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-xs">Chưa có ảnh</div>
                )}
                
                {/* Guidelines overlay */}
                <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute top-1/2 left-0 right-0 h-px bg-white/50"></div>
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/50"></div>
                </div>
            </div>

            {/* Sliders Control Panel */}
            <div className="grid grid-cols-1 gap-4">
                {/* Scale Slider */}
                <div>
                    <div className="flex justify-between mb-1">
                        <label className="text-xs font-bold text-gray-700 flex items-center gap-1"><ZoomIn size={14}/> Phóng to (Zoom)</label>
                        <span className="text-xs font-mono bg-white px-2 rounded border">{imageScale || 1}x</span>
                    </div>
                    <input 
                        type="range" 
                        min="1" 
                        max="3" 
                        step="0.1" 
                        value={imageScale || 1} 
                        onChange={(e) => onScaleChange(parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                </div>

                {/* Position X Slider */}
                <div>
                    <div className="flex justify-between mb-1">
                        <label className="text-xs font-bold text-gray-700 flex items-center gap-1"><MoveHorizontal size={14} /> Vị trí Ngang (Trái - Phải)</label>
                        <span className="text-xs font-mono bg-white px-2 rounded border">{x}%</span>
                    </div>
                    <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        step="1" 
                        value={x} 
                        onChange={(e) => handleXChange(parseInt(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                </div>

                 {/* Position Y Slider */}
                 <div>
                    <div className="flex justify-between mb-1">
                        <label className="text-xs font-bold text-gray-700 flex items-center gap-1"><MoveVertical size={14}/> Vị trí Dọc (Trên - Dưới)</label>
                        <span className="text-xs font-mono bg-white px-2 rounded border">{y}%</span>
                    </div>
                    <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        step="1" 
                        value={y} 
                        onChange={(e) => handleYChange(parseInt(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                </div>
            </div>
        </div>
    )
}
