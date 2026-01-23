
import { SystemConfig, Restaurant } from '../types';
import { RESTAURANTS, DELIVERY_SLOTS } from '../constants';

const CONFIG_KEY = 'GOMDON_CONFIG';
const RESTAURANT_CONFIG_KEY = 'GOMDON_RES_CONFIG';

const DEFAULT_CONFIG: SystemConfig = {
  maxMainPerFee: 3,
  maxSidePerFee: 5,
  paymentConfig: {
    bank: {
      bankId: 'MB', // MBBank
      accountNo: '0000123456789',
      accountName: 'NGUYEN VAN A',
      isEnabled: true // Default enabled
    },
    momo: {
      phoneNumber: '',
      accountName: '',
      isEnabled: false // Default disabled
    },
    zalopay: {
      phoneNumber: '',
      accountName: '',
      isEnabled: false // Default disabled
    }
  }
};

export const configService = {
  // 1. System Config (Rules)
  getConfig: (): SystemConfig => {
    const data = localStorage.getItem(CONFIG_KEY);
    if (!data) return DEFAULT_CONFIG;
    
    // Merge with default to ensure new fields exist
    const parsed = JSON.parse(data);
    
    // Migration logic for old structure if necessary
    if (!parsed.paymentConfig) {
       return { 
         ...DEFAULT_CONFIG, 
         paymentConfig: {
            ...DEFAULT_CONFIG.paymentConfig,
            bank: (parsed as any).bankConfig || DEFAULT_CONFIG.paymentConfig.bank
         }
       };
    }
    
    // Deep merge for payment config to ensure isEnabled exists
    const merged = { ...DEFAULT_CONFIG, ...parsed };
    merged.paymentConfig.bank = { ...DEFAULT_CONFIG.paymentConfig.bank, ...merged.paymentConfig.bank };
    merged.paymentConfig.momo = { ...DEFAULT_CONFIG.paymentConfig.momo, ...merged.paymentConfig.momo };
    merged.paymentConfig.zalopay = { ...DEFAULT_CONFIG.paymentConfig.zalopay, ...merged.paymentConfig.zalopay };

    return merged;
  },

  saveConfig: (config: SystemConfig) => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  },

  // 2. Restaurant Shipping Config (GOM DON FEE Override)
  // Trả về giá Gom Đơn mà Admin set cho quán (nếu có)
  getRestaurantGomDonFee: (restaurantId: string): number | undefined => {
    const map = configService.getRestaurantShippingMap();
    return map[restaurantId];
  },

  getRestaurantShippingMap: (): Record<string, number> => {
    const data = localStorage.getItem(RESTAURANT_CONFIG_KEY);
    return data ? JSON.parse(data) : {};
  },

  setRestaurantShipping: (restaurantId: string, fee: number) => {
    const map = configService.getRestaurantShippingMap();
    map[restaurantId] = fee;
    localStorage.setItem(RESTAURANT_CONFIG_KEY, JSON.stringify(map));
  }
};
