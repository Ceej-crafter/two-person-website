const { randomUUID, createHash } = require('node:crypto');
const { schoolClock, validDate, daySettings, defaultDay, featureSettings, defaultSettings,
  unavailableItem, availability, safeOrder, scheduleDetails, feedbackDetails } = require('./order-details.cjs');

const reply = (status, body) => ({ status, body });
const idPattern = '([0-9a-f-]+)';

function occurrenceId(scheduleId, date) {
  const hex = createHash('sha256').update(scheduleId + ':' + date).digest('hex').slice(0, 32);
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

async function featuresFor(store) {
  return featureSettings(await store.getFeatures() || defaultSettings());
}

async function materializeSchedules(store, now = new Date()) {
  const features = await featuresFor(store);
  if (!features.weeklyEnabled || (!features.orderingEnabled && !features.demoMode)) return 0;
  const clock = schoolClock(now);
  const day = await store.getDay(clock.date) || defaultDay(clock.date, features);
  const cutoff = day.cutoff > '08:40' ? '08:40' : day.cutoff;
  if (!features.demoMode && (day.closed || clock.time >= cutoff)) return 0;
  const scope = store.forMode(features.demoMode);
  const weekday = new Date(clock.date + 'T12:00:00Z').getUTCDay();
  const state = availability({ ...day, opens: '00:00' }, now, features);
  let created = 0;
  for (const schedule of await scope.listSchedules()) {
    const days = schedule.weekdays || [schedule.weekday];
    if (weekday < 1 || weekday > 5 || !schedule.active || !days.includes(weekday) || unavailableItem(schedule, features) ||
        !state.times.includes(schedule.arrivalTime)) continue;
    const { weekday: ignoredDay, weekdays: ignoredDays, active: ignoredActive, id: scheduleId, createdAt, ...details } = schedule;
    const order = { ...details, id: occurrenceId(scheduleId, clock.date), scheduleId, orderDate: clock.date,
      pricePerCup: 5, totalPrice: details.quantity * 5, status: 'ordered', createdAt: now.toISOString(),
      arrivedAt: null, completedAt: null, readyAt: null, paidAt: null, demo: features.demoMode };
    if (await scope.saveOrderIfNew(order)) created++;
  }
  return created;
}

async function eraseHistory(scope, id) {
  return scope.updateOrder(id, order => {
    if (order.status !== 'complete') throw Object.assign(new Error('Only delivered orders can be deleted.'), { status: 409 });
    const createdAt = order.createdAt;
    for (const key of Object.keys(order)) delete order[key];
    Object.assign(order, { id, createdAt, deleted: true });
  });
}

async function handleOrders({ method, path, query, body }, store) {
  try {
    const today = schoolClock().date;
    const features = await featuresFor(store);
    const scope = store.forMode(features.demoMode);
    if (method === 'GET' && path === '/api/availability') {
      return reply(200, availability(await store.getDay(today), new Date(), features));
    }
    if (method === 'POST' && path === '/api/orders') {
      const state = availability(await store.getDay(today), new Date(), features);
      if (state.closed) return reply(409, { error: state.reason });
      const details = safeOrder(body);
      const missing = unavailableItem(details, features);
      if (missing) return reply(409, { error: missing });
      if (!state.times.includes(details.arrivalTime)) return reply(409, { error: 'That pickup time has passed. Choose a later time.' });
      const order = { id: randomUUID(), ...details, orderDate: today, pricePerCup: 5,
        totalPrice: details.quantity * 5, status: 'ordered', createdAt: new Date().toISOString(),
        arrivedAt: null, completedAt: null, readyAt: null, paidAt: null, demo: features.demoMode };
      await scope.saveOrder(order);
      return reply(201, { order });
    }
    if (path === '/api/staff/features') {
      if (method === 'GET') return reply(200, { features });
      if (method === 'POST') {
        const updated = featureSettings(body);
        await store.saveFeatures(updated);
        return reply(200, { features: updated });
      }
    }
    if (method === 'GET' && path === '/api/staff/orders') {
      await materializeSchedules(store);
      return reply(200, { orders: await scope.listOrders(), demo: features.demoMode });
    }
    if (path === '/api/staff/day' && method === 'GET') {
      const date = query.get('date') || today;
      if (!validDate(date)) return reply(400, { error: 'Choose a valid date.' });
      return reply(200, { day: await store.getDay(date) || defaultDay(date, features), today });
    }
    if (path === '/api/staff/day' && method === 'POST') {
      const day = daySettings(body);
      await store.saveDay(day);
      return reply(200, { day });
    }
    if (path === '/api/schedules' && method === 'POST') {
      if (!features.weeklyEnabled) return reply(409, { error: 'Weekly schedules are paused.' });
      const details = scheduleDetails(body);
      const missing = unavailableItem(details, features);
      if (missing) return reply(409, { error: missing });
      const schedule = { ...details, id: randomUUID(), createdAt: new Date().toISOString(), demo: features.demoMode };
      await scope.saveSchedule(schedule);
      return reply(201, { schedule });
    }
    if (path === '/api/staff/schedules' && method === 'GET') {
      return reply(200, { schedules: await scope.listSchedules(), demo: features.demoMode });
    }
    const scheduleMatch = new RegExp('^/api/(staff/)?schedules/' + idPattern + '$', 'i').exec(path);
    if (scheduleMatch) {
      const scheduleScope = scheduleMatch[1] ? scope : store.forMode(query.get('demo') === '1');
      const id = scheduleMatch[2];
      if (method === 'GET') {
        const schedule = await scheduleScope.getSchedule(id);
        return schedule ? reply(200, { schedule }) : reply(404, { error: 'Schedule not found.' });
      }
      if (method === 'PUT') {
        const schedule = await scheduleScope.updateSchedule(id, current => {
          if (Object.keys(body).length === 1 && body.active === false) {
            current.active = false;
            return;
          }
          const updated = scheduleDetails({ ...current, ...body });
          if (updated.active && !current.active) {
            const missing = unavailableItem(updated, features);
            if (missing) throw new Error(missing);
          }
          Object.assign(current, updated);
        });
        return schedule ? reply(200, { schedule }) : reply(404, { error: 'Schedule not found.' });
      }
      if (method === 'DELETE') {
        const removed = await scheduleScope.deleteSchedule(id);
        return removed ? reply(200, { deleted: true }) : reply(404, { error: 'Schedule not found.' });
      }
    }
    if (path === '/api/staff/history' && method === 'DELETE') {
      let count = 0;
      for (const order of await scope.listOrders()) {
        if (order.status === 'complete' && await eraseHistory(scope, order.id)) count++;
      }
      return reply(200, { deleted: count });
    }
    const deleteMatch = new RegExp('^/api/staff/orders/' + idPattern + '$', 'i').exec(path);
    if (deleteMatch && method === 'DELETE') {
      const order = await eraseHistory(scope, deleteMatch[1]);
      return order ? reply(200, { deleted: true }) : reply(404, { error: 'Order not found.' });
    }
    const match = new RegExp('^/api/orders/' + idPattern + '/(arrived|feedback)$', 'i').exec(path);
    if (match && method === 'POST') {
      if (match[2] === 'feedback' && !features.feedbackEnabled) return reply(409, { error: 'Feedback is paused.' });
      if (match[2] === 'arrived' && !features.arrivalEnabled) return reply(409, { error: 'Arrival notices are paused.' });
      const orderScope = store.forMode(query.get('demo') === '1');
      const order = await orderScope.updateOrder(match[1], current => {
        if (match[2] === 'feedback') {
          if (current.status !== 'complete') throw Object.assign(new Error('Feedback opens after pickup.'), { status: 409 });
          const entry = feedbackDetails(body);
          current.feedbackEntries = [...(current.feedbackEntries || (current.feedback ? [current.feedback] : [])), entry];
          current.feedback = entry;
        } else if (current.status !== 'complete') {
          current.status = 'arrived';
          current.arrivedAt = new Date().toISOString();
        }
      });
      if (!order) return reply(404, { error: 'We could not find that order.' });
      if (match[2] === 'feedback') return reply(200, { feedback: order.feedback });
      return reply(200, { order });
    }
    const action = new RegExp('^/api/staff/orders/' + idPattern + '/(action|complete)$', 'i').exec(path);
    if (action && method === 'POST') {
      const choice = action[2] === 'complete' || body.action === 'complete' ? 'delivered' : body.action;
      if (!['ready', 'delivered', 'paid', 'unpaid'].includes(choice)) return reply(400, { error: 'Choose an order action.' });
      const order = await scope.updateOrder(action[1], current => {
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

module.exports = { handleOrders, materializeSchedules };
