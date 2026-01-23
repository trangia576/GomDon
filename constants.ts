
import { Restaurant, DeliverySlot } from './types';

export const RESTAURANTS: Restaurant[] = [
  {
    id: 'r1',
    name: 'Cơm Tấm Bụi Sài Gòn',
    category: 'Cơm Tấm',
    image: 'https://images.foody.vn/res/g1/386/prof/s640x400/foody-upload-api-foody-mobile-com-tam-bui-sai-gon-190322104523.jpg', 
    rating: 4.9,
    distance: '22km',
    address: '100 Thạch Thị Thanh, Quận 1',
    sortOrder: 1,
    openingTime: '06:00',
    closingTime: '23:00',
    allowedSlots: [], 
    menu: [
      { id: 'm1', name: 'Cơm Sườn non nướng', price: 65000, image: 'https://images.foody.vn/res/g1/386/s120x120/a9b58944-93e5-4a12-9c3f-c3029193796d.jpg', description: 'Sườn non nướng mật ong đậm đà', rating: 5.0, sold: 1500, type: 'main' },
      { id: 'm2', name: 'Cơm Sườn cốt lết', price: 55000, image: 'https://images.foody.vn/res/g1/386/s120x120/7a274154-f5dc-4c4d-b903-88220803517c.jpg', description: 'Miếng sườn to chà bá lửa', rating: 4.8, sold: 2000, type: 'main' },
      { id: 'm3', name: 'Cơm Ba rọi nướng', price: 60000, image: 'https://images.foody.vn/res/g1/386/s120x120/d198579e-c76b-4e89-be26-9d8213612502.jpg', description: 'Ba rọi nướng mềm thấm vị', rating: 4.7, sold: 850, type: 'main' },
      { id: 'm4', name: 'Cơm Gà nướng', price: 50000, image: 'https://images.foody.vn/res/g1/386/s120x120/foody-mobile-com-tam-bui-sai-gon-thach-thi-thanh-mb-jpg-561-635767781079549326.jpg', description: 'Đùi gà góc tư nướng', rating: 4.6, sold: 600, type: 'main' },
      { id: 's1', name: 'Canh khổ qua dồn thịt', price: 20000, image: 'https://images.foody.vn/res/g1/386/s120x120/foody-mobile-canh-kho-qua-jpg-447-635767781122204680.jpg', description: 'Thanh mát giải nhiệt', rating: 4.5, sold: 500, type: 'side' },
      { id: 's2', name: 'Trứng ốp la', price: 10000, image: 'https://images.foody.vn/res/g1/386/s120x120/foody-mobile-trung-op-la-jpg-860-635767781116110825.jpg', description: 'Trứng gà ta lòng đào', rating: 4.8, sold: 1200, type: 'side' },
      { id: 's5', name: 'Coca Cola', price: 15000, image: 'https://images.foody.vn/res/g1/386/s120x120/foody-mobile-coca-jpg-941-635767781128308434.jpg', description: 'Lon 330ml ướp lạnh', rating: 5.0, sold: 2000, type: 'side' },
    ]
  },
  {
    id: 'r2',
    name: 'Trà Sữa KOI Thé',
    category: 'Trà Sữa',
    image: 'https://picsum.photos/400/300?random=2',
    rating: 4.8,
    distance: '15km',
    address: '76 Nguyễn Chí Thanh, Quận 10',
    sortOrder: 2,
    openingTime: '09:00',
    closingTime: '22:00',
    allowedSlots: ['s2', 's3', 's5', 's6'], 
    menu: [
      { id: 'k1', name: 'Trà Sữa Trân Châu Hoàng Kim', price: 55000, image: 'https://picsum.photos/200/200?random=13', description: 'Size M - Best seller', rating: 5.0, sold: 3000, type: 'main' }, 
      { id: 'k2', name: 'Hồng Trà Macchiato', price: 45000, image: 'https://picsum.photos/200/200?random=14', description: 'Lớp kem béo ngậy', rating: 4.9, sold: 1200, type: 'main' },
      { id: 'k3', name: 'Trân châu thêm', price: 10000, image: 'https://picsum.photos/200/200?random=15', description: 'Topping', rating: 4.5, sold: 900, type: 'side' },
    ]
  },
  {
    id: 'r3',
    name: 'Bún Đậu Mắm Tôm Chí Phèo',
    category: 'Bún Đậu',
    image: 'https://picsum.photos/400/300?random=3',
    rating: 4.7,
    distance: '18km',
    address: '149 Nguyễn Gia Trí, Bình Thạnh',
    sortOrder: 3,
    openingTime: '10:00',
    closingTime: '22:00',
    allowedSlots: [],
    menu: [
      { id: 'b1', name: 'Mẹt Tá Lả', price: 65000, image: 'https://picsum.photos/200/200?random=16', description: 'Đầy đủ thịt, chả cốm, nem chua', rating: 4.8, sold: 800, type: 'main' },
      { id: 'b2', name: 'Bún Đậu Thịt Luộc', price: 45000, image: 'https://picsum.photos/200/200?random=17', description: 'Thịt chân giò luộc', rating: 4.6, sold: 400, type: 'main' },
      { id: 'b3', name: 'Nem Chua Rán', price: 30000, image: 'https://picsum.photos/200/200?random=98', description: '5 chiếc nóng hổi', rating: 5.0, sold: 600, type: 'side' },
      { id: 'b4', name: 'Nước sấu', price: 15000, image: 'https://picsum.photos/200/200?random=99', description: 'Chua ngọt giải khát', rating: 4.7, sold: 300, type: 'side' },
    ]
  }
];

// Explicit Slots allow full control over times for "Today" vs "Tomorrow"
export const DELIVERY_SLOTS: DeliverySlot[] = [
  // HÔM NAY
  {
    id: 's1',
    label: 'Trưa Nay',
    time: '11:30',
    cutoffTime: '11:00',
    currentUsers: 15,
    baseShipping: 25000,
    discountedShipping: 5000,
    status: 'open',
    isTomorrow: false
  },
  {
    id: 's2',
    label: 'Chiều Nay',
    time: '15:00',
    cutoffTime: '14:30',
    currentUsers: 8,
    baseShipping: 25000,
    discountedShipping: 10000,
    status: 'open',
    isTomorrow: false
  },
  {
    id: 's3',
    label: 'Tối Nay',
    time: '19:00',
    cutoffTime: '18:30',
    currentUsers: 22,
    baseShipping: 25000,
    discountedShipping: 0,
    status: 'open',
    isTomorrow: false
  },
  // NGÀY MAI
  {
    id: 's4',
    label: 'Trưa Mai',
    time: '11:30',
    cutoffTime: '11:00',
    currentUsers: 2,
    baseShipping: 25000,
    discountedShipping: 5000,
    status: 'open',
    isTomorrow: true
  },
  {
    id: 's5',
    label: 'Chiều Mai',
    time: '15:00',
    cutoffTime: '14:30',
    currentUsers: 0,
    baseShipping: 25000,
    discountedShipping: 10000,
    status: 'open',
    isTomorrow: true
  },
  {
    id: 's6',
    label: 'Tối Mai',
    time: '19:00',
    cutoffTime: '18:30',
    currentUsers: 5,
    baseShipping: 25000,
    discountedShipping: 0,
    status: 'open',
    isTomorrow: true
  }
];
