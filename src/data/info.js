// Names and short facts that menus need without building a level.
export const LEVELS = [
  { n: 0, name: 'Practice room', place: 'Practice' },
  { n: 1, name: 'Corner shop', learn: 'Commands, IP addresses, weak passwords', loot: 'Cash box key', minutes: 30, color: '#ff9f5a' },
  { n: 2, name: 'Insurance office', learn: 'Phishing, cameras, badges', loot: 'Master badge', minutes: 35, color: '#45d6c0' },
  { n: 3, name: 'Museum of Glass', learn: 'Secret codes and encryption', loot: 'The Glass City painting', minutes: 40, color: '#8fa8ff' },
  { n: 4, name: 'Data centre', learn: 'SQL injection, scanning, fighting back', loot: 'Hard drive', minutes: 45, color: '#5db7ff' },
  { n: 5, name: 'City Bank', learn: 'Everything together', loot: 'The vault file', minutes: 50, color: '#ffd25e' },
];
export const ITEMS = {
  torch: ['Torch', 'Lights your way. It also has UV light for invisible ink.'], brass: ['Small brass key', 'Opens a small cabinet.'], badge: ['Staff badge', 'Opens doors with a badge reader.'],
  uniform: ['Disguise', 'Ordinary guards ignore you while you walk. The chief and the dog do not.'], treat: ['Dog treat', 'Calms a guard dog for a minute.'], tap: ['Network tap', 'Plug it in to connect the Hacker to a hidden network.'],
};
export const SHOP = [
  { id: 'shoes', group: 'Gadgets', name: 'Soft shoes', text: 'Your footsteps are much quieter.', price: 600 }, { id: 'coins', group: 'Gadgets', name: 'Coin pouch', text: 'Start every job with 6 coins.', price: 400 }, { id: 'picks', group: 'Gadgets', name: 'Better lockpicks', text: 'The bright zone is wider.', price: 500 }, { id: 'loop', group: 'Gadgets', name: 'Long loop', text: 'Looped cameras stay looped for 50 seconds.', price: 700 },
  { id: 'gloves', group: 'Outfits', name: 'Crimson gloves', text: 'Red leather gloves for the Thief.', price: 250 }, { id: 'goldgloves', group: 'Outfits', name: 'Gold gloves', text: 'Subtle they are not.', price: 900 }, { id: 'amber', group: 'Outfits', name: 'Amber terminal', text: 'An old-school orange screen for the Hacker.', price: 250 },
  { id: 'neon', group: 'Safehouse', name: 'Neon sign', text: 'A pink sign for the back wall.', price: 300 }, { id: 'arcade', group: 'Safehouse', name: 'Arcade machine', text: 'It does not work, but it looks great.', price: 500 }, { id: 'rug', group: 'Safehouse', name: 'Soft rug', text: 'Ties the room together.', price: 200 }, { id: 'fish', group: 'Safehouse', name: 'Fish tank', text: 'Three fish and no questions.', price: 450 },
];
