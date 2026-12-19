import { getStore } from '@netlify/blobs';
import { randomUUID } from 'node:crypto';
import details from '../../order-details.cjs';

const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store' },
});

async function allOrders(store) {
  const orders = [];
  for await (const page of store.list({ paginate: true })) {
    const records = await Promise.all(page.blobs.map(({ key }) => store.get(key, { type: 'json' })));
    orders.push(...records.filter(Boolean));
  }
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export default async function orders(request) {
  const path = new URL(request.url).pathname;
  const store = getStore({ name: 'grauer-orders', consistency: 'strong' });
  try {
    if (path === '/api/orders' && request.method === 'POST') {
      let detailsForOrder;
      try {
        detailsForOrder = details.safeOrder(await request.json());
      } catch (error) {
        return json({ error: error.message || 'Please check your order.' }, 400);
      }
      const order = {
        id: randomUUID(), ...detailsForOrder,
        pricePerCup: 5, totalPrice: detailsForOrder.quantity * 5,
        status: 'ordered', createdAt: new Date().toISOString(),
        arrivedAt: null, completedAt: null,
      };
      await store.setJSON(order.id, order);
      return json({ order }, 201);
    }

    const arrival = path.match(/^\/api\/orders\/([0-9a-f-]+)\/arrived$/i);
    if (arrival && request.method === 'POST') {
      const order = await store.get(arrival[1], { type: 'json' });
      if (!order) return json({ error: 'We could not find that order.' }, 404);
      if (order.status !== 'complete') {
        order.status = 'arrived';
        order.arrivedAt = new Date().toISOString();
        await store.setJSON(order.id, order);
      }
      return json({ order });
    }

    if (path.startsWith('/api/staff/')) {
      const pin = process.env.STAFF_PIN;
      if (!pin) return json({ error: 'Staff access is not configured.' }, 503);
      if (request.headers.get('x-staff-pin') !== pin) return json({ error: 'That staff PIN did not match.' }, 401);
      if (path === '/api/staff/orders' && request.method === 'GET') {
        return json({ orders: await allOrders(store) });
      }
      const complete = path.match(/^\/api\/staff\/orders\/([0-9a-f-]+)\/complete$/i);
      if (complete && request.method === 'POST') {
        const order = await store.get(complete[1], { type: 'json' });
        if (!order) return json({ error: 'We could not find that order.' }, 404);
        if (order.status !== 'complete') {
          order.status = 'complete';
          order.completedAt = new Date().toISOString();
          await store.setJSON(order.id, order);
        }
        return json({ order });
      }
    }
    return json({ error: 'That endpoint was not found.' }, 404);
  } catch {
    return json({ error: 'We could not save or load orders right now. Please try again.' }, 500);
  }
}

export const config = { path: '/api/*' };
