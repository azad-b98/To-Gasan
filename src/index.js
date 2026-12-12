const ADMIN_PASSWORD = 'adm1';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Password'
    }
  });
}

function isAuthorized(request) {
  const pwd = request.headers.get('X-Admin-Password');
  return pwd === ADMIN_PASSWORD;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return jsonResponse({ ok: true }, 204);
    }

    // API Routes: /api/work-orders and /api/work-orders/:id
    if (url.pathname === '/api/work-orders' || url.pathname.startsWith('/api/work-orders/')) {
      const id = url.pathname.startsWith('/api/work-orders/')
        ? decodeURIComponent(url.pathname.slice('/api/work-orders/'.length))
        : null;

      try {
        // GET semua rekod
        if (request.method === 'GET' && !id) {
          const { results } = await env.DB.prepare(
            'SELECT * FROM work_orders ORDER BY datetime(created_at) DESC, id DESC'
          ).all();
          return jsonResponse(results || []);
        }

        // Semak kebenaran untuk POST, PATCH, DELETE
        if (!isAuthorized(request)) {
          return jsonResponse({ error: 'Unauthorized' }, 401);
        }

        // POST rekod baru
        if (request.method === 'POST' && !id) {
          const body = await request.json();
          const newId = crypto.randomUUID();
          const createdAt = new Date().toISOString();

          await env.DB.prepare(`
            INSERT INTO work_orders (
              id, work_type, location, block, level, job_category,
              pic_name, order_note, status, completion_note, created_at, completed_at,
              priority, kategori, tahap
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(
            newId,
            body.work_type || 'Layout',
            body.location || '',
            body.block ?? null,
            body.level ?? null,
            body.job_category || '',
            body.pic_name || '',
            body.order_note ?? null,
            body.status || 'Dalam Proses',
            body.completion_note ?? null,
            createdAt,
            body.completed_at ?? null,
            body.priority || '-',
            body.kategori || '-',
            body.tahap || '-'
          ).run();

          const created = await env.DB.prepare('SELECT * FROM work_orders WHERE id = ?')
            .bind(newId)
            .first();
          return jsonResponse(created, 201);
        }

        // PATCH kemas kini rekod sedia ada
        if (request.method === 'PATCH' && id) {
          const existing = await env.DB.prepare('SELECT * FROM work_orders WHERE id = ?')
            .bind(id)
            .first();
          if (!existing) {
            return jsonResponse({ error: 'Rekod tidak ditemui' }, 404);
          }

          const body = await request.json();
          const updated = {
            work_type: body.work_type !== undefined ? body.work_type : existing.work_type,
            location: body.location !== undefined ? body.location : existing.location,
            block: body.block !== undefined ? body.block : existing.block,
            level: body.level !== undefined ? body.level : existing.level,
            job_category: body.job_category !== undefined ? body.job_category : existing.job_category,
            pic_name: body.pic_name !== undefined ? body.pic_name : existing.pic_name,
            order_note: body.order_note !== undefined ? body.order_note : existing.order_note,
            status: body.status !== undefined ? body.status : existing.status,
            completion_note: body.completion_note !== undefined ? body.completion_note : existing.completion_note,
            completed_at: body.completed_at !== undefined ? body.completed_at : existing.completed_at,
            priority: body.priority !== undefined ? body.priority : (existing.priority || '-'),
            kategori: body.kategori !== undefined ? body.kategori : (existing.kategori || '-'),
            tahap: body.tahap !== undefined ? body.tahap : (existing.tahap || '-')
          };

          await env.DB.prepare(`
            UPDATE work_orders SET
              work_type = ?, location = ?, block = ?, level = ?,
              job_category = ?, pic_name = ?, order_note = ?,
              status = ?, completion_note = ?, completed_at = ?,
              priority = ?, kategori = ?, tahap = ?
            WHERE id = ?
          `).bind(
            updated.work_type,
            updated.location,
            updated.block,
            updated.level,
            updated.job_category,
            updated.pic_name,
            updated.order_note,
            updated.status,
            updated.completion_note,
            updated.completed_at,
            updated.priority,
            updated.kategori,
            updated.tahap,
            id
          ).run();

          const row = await env.DB.prepare('SELECT * FROM work_orders WHERE id = ?')
            .bind(id)
            .first();
          return jsonResponse(row);
        }

        // DELETE padam rekod
        if (request.method === 'DELETE' && id) {
          await env.DB.prepare('DELETE FROM work_orders WHERE id = ?').bind(id).run();
          return jsonResponse({ deleted: true, id });
        }

        return jsonResponse({ error: 'Method not allowed' }, 405);
      } catch (err) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // Serve fail statik dari folder ./public
    return env.ASSETS.fetch(request);
  }
};