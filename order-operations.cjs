const { randomUUID } = require('node:crypto');
const { schoolClock, validDate, daySettings, defaultDay, availability, safeOrder, feedbackDetails } = require('./order-details.cjs');

const reply = (status, body) => ({ status, body });

async function handleOrders({ method, path, query, body }, store) {
  try {
    const today = schoolClock().date;
    if (method === 'GET' && path === '/api/availability') {
      return reply(200, availability(await store.getDay(today)));
    }
    if (method === 'POST' && path === '/api/orders') {
      const state = availability(await store.getDay(today));
      if (state.closed) return reply(409, { error: state.reason });
      const details = safeOrder(body);
      if (!state.times.includes(details.arrivalTime)) return reply(409, { error: 'That pickup time has passed. Choose a later time.' });
      const order = { id: randomUUID(), ...details, orderDate: today, pricePerCup: 5,
        totalPrice: details.quantity * 5, status: 'ordered', createdAt: new Date().toISOString(),
        arrivedAt: null, completedAt: null, readyAt: null, paidAt: null };
      await store.saveOrder(order);
      return reply(201, { order });
    }
    if (method === 'GET' && path === '/api/staff/orders') {
      return reply(200, { orders: await store.listOrders() });
    }
    if (path === '/api/staff/day' && method === 'GET') {
      const date = query.get('date') || today;
      if (!validDate(date)) return reply(400, { error: 'Choose a valid date.' });
      return reply(200, { day: await store.getDay(date) || defaultDay(date), today });
    }
    if (path === '/api/staff/day' && method === 'POST') {
      const day = daySettings(body);
      await store.saveDay(day);
      return reply(200, { day });
    }
    const match = /^\/api\/orders\/([0-9a-f-]+)\/(arrived|feedback)$/i.exec(path);
    if (match && method === 'POST') {
      const order = await store.updateOrder(match[1], current => {
        if (match[2] === 'feedback') {
          if (current.status !== 'complete') throw Object.assign(new Error('Feedback opens after pickup.'), { status: 409 });
          current.feedback = feedbackDetails(body);
        } else if (current.status !== 'complete') {
          current.status = 'arrived';
          current.arrivedAt = new Date().toISOString();
        }
      });
      if (!order) return reply(404, { error: 'We could not find that order.' });
      if (match[2] === 'feedback') return reply(200, { feedback: order.feedback });
      return reply(200, { order });
    }
    const action = /^\/api\/staff\/orders\/([0-9a-f-]+)\/(action|complete)$/i.exec(path);
    if (action && method === 'POST') {
      const choice = action[2] === 'complete' ? 'delivered' : body.action;
      if (!['ready', 'delivered', 'paid', 'unpaid'].includes(choice)) return reply(400, { error: 'Choose an order action.' });
      const order = await store.updateOrder(action[1], current => {
        const now = new Date().toISOString();
        if (choice === 'ready') current.readyAt = current.readyAt || now;
        else if (choice === 'delivered') {
          current.status = 'complete';
          current.completedAt = current.completedAt || now;
        } else if (choice === 'paid') current.paidAt = current.paidAt || now;
        else current.paidAt = null;
      });
      if (!order) return reply(404, { error: 'We could not find that order.' });
      return reply(200, { order });
    }
    return reply(404, { error: 'That endpoint was not found.' });
  } catch (error) {
    return reply(error.status || 400, { error: error.message || 'Could not save the changes.' });
  }
}

module.exports = { handleOrders };
