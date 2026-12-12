CREATE TABLE IF NOT EXISTS work_orders (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
    work_type TEXT NOT NULL CHECK (work_type IN ('Layout', 'Detail')),
    location TEXT NOT NULL,
    block TEXT,
    level TEXT,
    job_category TEXT NOT NULL,
    pic_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Dalam Proses' CHECK (status IN ('Dalam Proses', 'Selesai')),
    completion_note TEXT,
    order_note TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    completed_at TEXT
);

ALTER TABLE work_orders ADD COLUMN priority TEXT NOT NULL DEFAULT '-';
ALTER TABLE work_orders ADD COLUMN kategori TEXT NOT NULL DEFAULT '-';
ALTER TABLE work_orders ADD COLUMN tahap TEXT NOT NULL DEFAULT '-';

CREATE INDEX IF NOT EXISTS idx_work_orders_priority ON work_orders (priority);
CREATE INDEX IF NOT EXISTS idx_work_orders_kategori ON work_orders (kategori);
CREATE INDEX IF NOT EXISTS idx_work_orders_tahap ON work_orders (tahap);

CREATE INDEX IF NOT EXISTS idx_work_orders_created_at ON work_orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders (status);
CREATE INDEX IF NOT EXISTS idx_work_orders_work_type ON work_orders (work_type);