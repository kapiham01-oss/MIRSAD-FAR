
import * as SQLite from "expo-sqlite";

const DATABASE_NAME = "mirsad.db";

let databaseInstance = null;

export async function getDatabase() {
  if (!databaseInstance) {
    databaseInstance = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await databaseInstance.execAsync("PRAGMA foreign_keys = ON;");
  }

  return databaseInstance;
}

export async function initDatabase() {
  const db = await getDatabase();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_number TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      year INTEGER,
      chassis_number TEXT,
      mileage REAL DEFAULT 0,
      fuel_level REAL DEFAULT 0,
      status TEXT DEFAULT 'operational',
      notes TEXT,
      image_uri TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      inspection_date TEXT NOT NULL,
      engine TEXT,
      brakes TEXT,
      tires TEXT,
      battery TEXT,
      oil TEXT,
      filters TEXT,
      lights TEXT,
      leaks TEXT,
      bodywork TEXT,
      equipment TEXT,
      general_status TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE TABLE IF NOT EXISTS maintenance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      maintenance_type TEXT NOT NULL,
      description TEXT,
      start_date TEXT,
      end_date TEXT,
      mileage REAL,
      cost REAL DEFAULT 0,
      responsible_person TEXT,
      status TEXT DEFAULT 'planned',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE TABLE IF NOT EXISTS fuel_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      record_date TEXT NOT NULL,
      mileage REAL,
      liters REAL NOT NULL,
      price REAL DEFAULT 0,
      fuel_type TEXT,
      station TEXT,
      cost REAL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE TABLE IF NOT EXISTS parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT,
      quantity REAL DEFAULT 0,
      minimum_quantity REAL DEFAULT 0,
      unit TEXT DEFAULT 'piece',
      unit_price REAL DEFAULT 0,
      location TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL,
      movement_type TEXT NOT NULL,
      quantity REAL NOT NULL,
      movement_date TEXT NOT NULL,
      responsible_person TEXT,
      reason TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (part_id) REFERENCES parts(id)
    );

    CREATE TABLE IF NOT EXISTS vehicle_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      departure_date TEXT,
      departure_mileage REAL,
      departure_fuel REAL,
      return_date TEXT,
      return_mileage REAL,
      return_fuel REAL,
      registered_by TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE TABLE IF NOT EXISTS wrecker_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL UNIQUE,
      capacity TEXT,
      equipment_status TEXT,
      inspection_date TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE TABLE IF NOT EXISTS app_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL DEFAULT '',
      full_name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL,
      pin_hash TEXT,
      password_hash TEXT,
      active INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_name TEXT,
      action TEXT NOT NULL,
      table_name TEXT NOT NULL,
      record_id INTEGER,
      details TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_key TEXT NOT NULL UNIQUE,
      setting_value TEXT
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER,
      related_type TEXT,
      related_id INTEGER,
      file_name TEXT,
      file_uri TEXT NOT NULL,
      file_type TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE INDEX IF NOT EXISTS idx_vehicle_category
    ON vehicles(category);

    CREATE INDEX IF NOT EXISTS idx_vehicle_status
    ON vehicles(status);

    CREATE INDEX IF NOT EXISTS idx_inspection_vehicle
    ON inspections(vehicle_id);

    CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle
    ON maintenance(vehicle_id);

    CREATE INDEX IF NOT EXISTS idx_fuel_vehicle
    ON fuel_records(vehicle_id);

    CREATE INDEX IF NOT EXISTS idx_audit_date
    ON audit_logs(created_at);
  `);

  // Additive compatibility migrations for databases created by earlier builds.
  // Existing user data is preserved; no tables are dropped or reset.
  const ensureColumn = async (table, column, definition) => {
    const columns = await db.getAllAsync(`PRAGMA table_info(${table})`);
    if (!columns.some((item) => item.name === column)) {
      await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  };

  // Compatibility columns for databases created by earlier MIRSAD prototypes.
  const compatibility = {
    vehicles: { brand: 'TEXT', model: 'TEXT', year: 'INTEGER', chassis_number: 'TEXT', mileage: 'REAL DEFAULT 0', fuel_level: 'REAL DEFAULT 0', status: "TEXT DEFAULT 'operational'", notes: 'TEXT', image_uri: 'TEXT', updated_at: 'TEXT' },
    inspections: { engine: 'TEXT', brakes: 'TEXT', tires: 'TEXT', battery: 'TEXT', oil: 'TEXT', filters: 'TEXT', lights: 'TEXT', leaks: 'TEXT', bodywork: 'TEXT', equipment: 'TEXT', general_status: 'TEXT', notes: 'TEXT' },
    maintenance: { description: 'TEXT', start_date: 'TEXT', end_date: 'TEXT', mileage: 'REAL', cost: 'REAL DEFAULT 0', responsible_person: 'TEXT', status: "TEXT DEFAULT 'planned'", notes: 'TEXT' },
    fuel_records: { mileage: 'REAL', liters: 'REAL DEFAULT 0', price: 'REAL DEFAULT 0', fuel_type: 'TEXT', station: 'TEXT', cost: 'REAL DEFAULT 0', notes: 'TEXT' },
    parts: { reference: "TEXT NOT NULL DEFAULT ''", part_number: 'TEXT', category: 'TEXT', quantity: 'REAL DEFAULT 0', minimum_quantity: 'REAL DEFAULT 0', unit: "TEXT DEFAULT 'piece'", unit_price: 'REAL DEFAULT 0', location: 'TEXT', notes: 'TEXT', updated_at: 'TEXT' },
    stock_movements: { movement_type: 'TEXT', quantity: 'REAL DEFAULT 0', movement_date: 'TEXT', responsible_person: 'TEXT', reason: 'TEXT', notes: 'TEXT' },
    vehicle_logs: { departure_date: 'TEXT', departure_mileage: 'REAL', departure_fuel: 'REAL', return_date: 'TEXT', return_mileage: 'REAL', return_fuel: 'REAL', registered_by: 'TEXT', notes: 'TEXT' },
    wrecker_records: { capacity: 'TEXT', lifting_capacity: 'TEXT', equipment_status: 'TEXT', inspection_date: 'TEXT', maintenance_notes: 'TEXT', general_notes: 'TEXT', notes: 'TEXT' },
    app_users: { display_name: "TEXT NOT NULL DEFAULT ''", full_name: "TEXT NOT NULL DEFAULT ''", pin_hash: 'TEXT', password_hash: 'TEXT', active: 'INTEGER DEFAULT 1', is_active: 'INTEGER DEFAULT 1' }
  };
  for (const [table, columns] of Object.entries(compatibility)) {
    for (const [column, definition] of Object.entries(columns)) {
      await ensureColumn(table, column, definition);
    }
  }

  // Keep the legacy and current user-name/status fields synchronized.
  await db.execAsync(`
    UPDATE app_users SET full_name = COALESCE(NULLIF(full_name, ''), display_name, '');
    UPDATE app_users SET display_name = COALESCE(NULLIF(display_name, ''), full_name, '');
    UPDATE app_users SET is_active = COALESCE(is_active, active, 1);
  `);

  return db;
}

export async function executeSql(sql, params = []) {
  const db = await getDatabase();
  return db.runAsync(sql, params);
}

export async function queryAll(sql, params = []) {
  const db = await getDatabase();
  return db.getAllAsync(sql, params);
}

export async function queryFirst(sql, params = []) {
  const db = await getDatabase();
  return db.getFirstAsync(sql, params);
}
