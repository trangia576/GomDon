
import { DeliverySlot } from '../types';
import { DELIVERY_SLOTS as DEFAULT_SLOTS } from '../constants';

const SLOTS_KEY = 'GOMDON_SLOTS';

export const slotService = {
  init: () => {
    const data = localStorage.getItem(SLOTS_KEY);
    if (!data) {
      localStorage.setItem(SLOTS_KEY, JSON.stringify(DEFAULT_SLOTS));
    }
  },

  getAll: (): DeliverySlot[] => {
    const data = localStorage.getItem(SLOTS_KEY);
    return data ? JSON.parse(data) : DEFAULT_SLOTS;
  },

  getActive: (): DeliverySlot[] => {
    const slots = slotService.getAll();
    return slots.filter(s => s.status !== 'closed');
  },

  save: (slots: DeliverySlot[]) => {
    localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
  },

  add: (slot: DeliverySlot) => {
    const slots = slotService.getAll();
    slots.push(slot);
    slotService.save(slots);
  },

  update: (updatedSlot: DeliverySlot) => {
    const slots = slotService.getAll();
    const index = slots.findIndex(s => s.id === updatedSlot.id);
    if (index !== -1) {
      slots[index] = updatedSlot;
      slotService.save(slots);
    }
  },

  delete: (id: string) => {
    const slots = slotService.getAll();
    const newSlots = slots.filter(s => s.id !== id);
    slotService.save(newSlots);
  }
};

slotService.init();
