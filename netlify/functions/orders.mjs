import storeModule from '../../order-operations.cjs';
import { createStore } from '../../netlify-store.mjs';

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
    const body = ['POST', 'PUT'].includes(request.method) && request.headers.get('content-type')?.includes('application/json')
      ? await request.json() : {};
    const result = await storeModule.handleOrders({
      method: request.method, path: url.pathname, query: url.searchParams, body,
    }, createStore());
    return json(result.body, result.status);
  } catch {
    return json({ error: 'Could not save or load orders. Please try again.' }, 500);
  }
}

export const config = { path: '/api/*' };
