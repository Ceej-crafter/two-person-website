import { getStore } from '@netlify/blobs';
import operations from '../../order-operations.cjs';

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

export default async function orders(request) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/staff/')) {
    const pin = process.env.STAFF_PIN;
    if (!pin) return json({ error: 'Staff access is not configured.' }, 503);
    if (request.headers.get('x-staff-pin') !== pin) return json({ error: 'That staff PIN did not match.' }, 401);
  }
  try {
    const orders = getStore({ name: 'grauer-orders', consistency: 'strong' });
    const days = getStore({ name: 'grauer-days', consistency: 'strong' });
    const store = {
      getOrder: id => orders.get(id, { type: 'json' }),
      saveOrder: order => orders.setJSON(order.id, order),
      async updateOrder(id, change) {
        for (let attempt = 0; attempt < 5; attempt++) {
          const record = await orders.getWithMetadata(id, { type: 'json' });
          if (!record) return null;
          if (!record.etag) throw new Error('Could not read the current order version.');
          change(record.data);
          const result = await orders.setJSON(id, record.data, { onlyIfMatch: record.etag });
          if (result.modified) return record.data;
        }
        throw new Error('This order changed. Please try again.');
      },
      getDay: date => days.get(date, { type: 'json' }),
      saveDay: day => days.setJSON(day.date, day),
      async listOrders() {
        const result = [];
        for await (const page of orders.list({ paginate: true })) {
          const records = await Promise.all(page.blobs.map(({ key }) => orders.get(key, { type: 'json' })));
          result.push(...records.filter(Boolean));
        }
        return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
    };
    const body = request.method === 'POST' && request.headers.get('content-type')?.includes('application/json')
      ? await request.json() : {};
    const result = await operations.handleOrders({ method: request.method, path: url.pathname, query: url.searchParams, body }, store);
    return json(result.body, result.status);
  } catch {
    return json({ error: 'Could not save or load orders. Please try again.' }, 500);
  }
}

export const config = { path: '/api/*' };
