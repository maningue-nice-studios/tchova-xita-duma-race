// Every number that decides how the race plays is in this file, so that the team can tune it without reading the rest.
export const RULES = {
  // How a race is won: 'first' = first cart across the line, 'sales' = most money from coconuts.
  // This is only the choice the menu opens with. The player can switch it there.
  winBy: 'first',
  coconuts: 24,          // on every cart at the start
  priceStreet: 30,       // meticais per coconut, a customer on the pavement
  priceCar: 50,          // meticais per coconut, a customer in a car
  marketCloses: 30,      // 'sales' only: seconds the others have to arrive after the first cart
  run: 10.6,             // metres per second, a fresh runner on the flat with an empty cart
  loadSlows: 0.10,       // share of speed lost with a full cart
  sprint: 1.30,          // speed while sprinting
  sprintSeconds: 4.5,    // from full breath to none
  breathBack: 11,        // seconds from none to full
  slope: 44,             // metres per second gained or lost for a slope of 1
  sellSpeed: 7.6,        // ride slower than this beside a customer to sell
  saleBreath: 0.18,      // breath won back with each sale
  drinkBoost: 1.16, drinkSeconds: 3.5, drinkWait: 5,
  crashLoses: 2, holeLoses: 1, stun: 0.85, safeAfterCrash: 1.8,
};
export const LEVELS = {
  easy:   { rivals: 0.90, cars: 0.65 },
  normal: { rivals: 0.965, cars: 1 },
  hard:   { rivals: 1.02, cars: 1.25 },
};
// Invented people. speed, breath and steer are small differences around 1.
export const SELLERS = [
  { id: 'zito',    name: 'Zito',      cart: 'ESTAMOS JUNTOS', speed: 1.00, breath: 1.00, steer: 1.00, paint: 0xe8432e, trim: 0xffd23f, shirt: 0xffd23f, legs: 0x27406b, skin: 0x5a3622, hat: 'cap',     hatCol: 0xe8432e },
  { id: 'nelinha', name: 'Nelinha',   cart: 'MANINGUE NICE',  speed: 0.985, breath: 1.18, steer: 1.05, paint: 0x1583c7, trim: 0xffffff, shirt: 0xf26ca7, legs: 0x3b2a63, skin: 0x6b4128, hat: 'scarf',   hatCol: 0xffb52e },
  { id: 'abel',    name: 'Tio Abel',  cart: 'DEVAGAR, NADA!', speed: 0.975, breath: 1.10, steer: 1.16, paint: 0x1f8f4e, trim: 0xffe9a8, shirt: 0xf4f1e6, legs: 0x6d5a3c, skin: 0x4a2c1c, hat: 'straw',   hatCol: 0xe0bf74 },
  { id: 'dino',    name: 'Dino',      cart: 'HÁ-DE PEGAR',    speed: 1.02, breath: 0.86, steer: 0.94, paint: 0xf59a1b, trim: 0x2b2118, shirt: 0x17a398, legs: 0x22242c, skin: 0x7a4c30, hat: 'none',    hatCol: 0 },
  { id: 'rosa',    name: 'Mana Rosa', cart: 'BOA SORTE',      speed: 1.00, breath: 1.04, steer: 0.97, paint: 0x7b3fa0, trim: 0xffd23f, shirt: 0xe8432e, legs: 0xf2b134, skin: 0x553220, hat: 'scarf',   hatCol: 0x2aa876 },
];
