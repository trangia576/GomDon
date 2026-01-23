
import { Restaurant } from '../types';
import { RESTAURANTS as DEFAULT_RESTAURANTS } from '../constants';

const RESTAURANT_KEY = 'GOMDON_RESTAURANTS';

export const restaurantService = {
  // Initialize with defaults if empty
  init: () => {
    const data = localStorage.getItem(RESTAURANT_KEY);
    if (!data) {
      localStorage.setItem(RESTAURANT_KEY, JSON.stringify(DEFAULT_RESTAURANTS));
    }
  },

  getAll: (): Restaurant[] => {
    const data = localStorage.getItem(RESTAURANT_KEY);
    const restaurants: Restaurant[] = data ? JSON.parse(data) : DEFAULT_RESTAURANTS;
    // Sort by sortOrder (ascending)
    return restaurants.sort((a, b) => (a.sortOrder || 9999) - (b.sortOrder || 9999));
  },

  save: (restaurant: Restaurant) => {
    const restaurants = restaurantService.getAll();
    const index = restaurants.findIndex(r => r.id === restaurant.id);
    if (index >= 0) {
      restaurants[index] = restaurant;
    } else {
      restaurants.push(restaurant);
    }
    localStorage.setItem(RESTAURANT_KEY, JSON.stringify(restaurants));
  },

  // New method to update multiple restaurants at once (for reordering)
  updateAll: (updatedRestaurants: Restaurant[]) => {
    localStorage.setItem(RESTAURANT_KEY, JSON.stringify(updatedRestaurants));
  },

  delete: (id: string) => {
    let restaurants = restaurantService.getAll();
    restaurants = restaurants.filter(r => r.id !== id);
    localStorage.setItem(RESTAURANT_KEY, JSON.stringify(restaurants));
  },

  getById: (id: string): Restaurant | undefined => {
    const restaurants = restaurantService.getAll();
    return restaurants.find(r => r.id === id);
  }
};

// Auto-init on load
restaurantService.init();
