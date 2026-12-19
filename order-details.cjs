const ARRIVAL_TIMES = ['8:10 AM', '8:15 AM', '8:20 AM', '8:25 AM', '8:30 AM', '8:35 AM', '8:40 AM'];

function text(value, max = 80) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function safeOrder(input) {
  const name = text(input.name, 50);
  const roast = text(input.roast, 12);
  const cream = text(input.cream, 12);
  const milk = cream === 'none' ? '' : text(input.milk, 12);
  const quantity = Number(input.quantity);
  const vehicle = text(input.vehicle, 20);
  const color = text(input.color, 20);
  const arrivalTime = text(input.arrivalTime, 20);
  const notes = text(input.notes, 300);
  if (!name) throw new Error('Add your name so we know who to look for.');
  if (!['light', 'dark'].includes(roast)) throw new Error('Choose a roast.');
  if (!['none', 'light', 'medium', 'heavy'].includes(cream)) throw new Error('Choose a cream amount.');
  if (cream !== 'none' && !['regular', 'almond'].includes(milk)) throw new Error('Choose regular or almond milk.');
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 4) throw new Error('Choose between 1 and 4 cups.');
  if (vehicle && !['Sedan', 'SUV', 'Minivan', 'Truck', 'Hatchback', 'Other'].includes(vehicle)) throw new Error('Choose a vehicle type from the list.');
  const colors = ['Black', 'White', 'Gray', 'Silver', 'Blue', 'Red', 'Green', 'Brown', 'Beige', 'Other'];
  if (color && !colors.includes(color)) throw new Error('Choose a vehicle color from the list.');
  if (arrivalTime && !ARRIVAL_TIMES.includes(arrivalTime)) throw new Error('Choose an arrival time from the list.');
  return { name, roast, cream, milk, quantity, vehicle, color, arrivalTime, notes };
}

module.exports = { safeOrder };
