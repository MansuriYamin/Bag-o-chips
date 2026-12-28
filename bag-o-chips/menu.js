// EDIT THIS FILE to change the shop details, menu and prices.
// Everything marked SAMPLE is made up and must be replaced before customers use it.

export const SHOP = {
  name: "Bag O' Chips",
  address: 'Al Burooj Road, Makarba, Ahmedabad',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Al+Burooj+Road+Makarba+Ahmedabad',
  hoursText: 'Saturday and Sunday, 7 PM to 12 AM',
  openDays: [6, 0],     // 0 = Sunday, 6 = Saturday
  openHour: 19,         // 7 PM, closes at midnight
  instagram: '',        // your handle without the @, e.g. 'bagochips'. Copied for customers when they share.
  tagOffer: '',         // e.g. 'Show your tagged story, get a free sauce'. Shown after a video is made; empty = hidden.
  samplePrices: true,   // set to false once the real prices are in; hides the "sample prices" note
};

// SAMPLE flavours and prices. price = the packet with chips only, in rupees.
export const PACKS = [
  { id: 'masala', name: 'Masala', price: 50, color: '#5b1fa6' },
  { id: 'chilli', name: 'Red chilli', price: 50, color: '#c5161d' },
  { id: 'onion', name: 'Cream & onion', price: 50, color: '#15803d' },
  { id: 'salted', name: 'Classic salted', price: 40, color: '#1259c3' },
];

// SAMPLE fillings and prices. "look" picks the 3D model (see js/food.js).
export const FILLINGS = [
  { id: 'jalapeno', step: 'veggies', name: 'Jalapeño', price: 15, look: 'jalapeno', veg: true },
  { id: 'capsicum', step: 'veggies', name: 'Red capsicum', price: 10, look: 'capsicum', veg: true },
  { id: 'onionring', step: 'veggies', name: 'Onion', price: 5, look: 'onion', veg: true },
  { id: 'corn', step: 'veggies', name: 'Sweet corn', price: 10, look: 'corn', veg: true },
  { id: 'olive', step: 'veggies', name: 'Black olives', price: 15, look: 'olive', veg: true },
  { id: 'coriander', step: 'veggies', name: 'Coriander', price: 5, look: 'coriander', veg: true },
  { id: 'chicken', step: 'protein', name: 'Grilled chicken', price: 50, look: 'chicken', veg: false },
  { id: 'paneer', step: 'protein', name: 'Paneer', price: 40, look: 'paneer', veg: true },
  { id: 'mayo', step: 'sauces', name: 'Garlic mayo', price: 10, sauce: '#fff6e0', veg: true },
  { id: 'cheese', step: 'sauces', name: 'Cheese sauce', price: 20, sauce: '#ffb70f', veg: true },
  { id: 'mint', step: 'sauces', name: 'Mint chutney', price: 10, sauce: '#4f9a2c', veg: true },
  { id: 'hot', step: 'sauces', name: 'Hot chilli', price: 10, sauce: '#c81a12', veg: true },
];

// SAMPLE ready-made bags.
export const READY = [
  { name: 'Makarba special', pack: 'masala', fill: ['chicken', 'jalapeno', 'capsicum', 'coriander', 'mayo', 'cheese'] },
  { name: 'Full garden', pack: 'onion', fill: ['paneer', 'corn', 'capsicum', 'olive', 'onionring', 'mint', 'mayo'] },
  { name: 'Midnight fire', pack: 'chilli', fill: ['chicken', 'jalapeno', 'onionring', 'hot', 'cheese'] },
];
