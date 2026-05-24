/**
 * TrueBite — Database Initializer
 * 
 * Opens (or creates) the local SQLite database and
 * ensures the CallLogs table exists on first launch.
 */

import SQLite from 'react-native-sqlite-storage';
import { DATABASE_NAME, SQL_CREATE_CALL_LOGS } from './schema';

// Enable promise-based API
SQLite.enablePromise(true);

let dbInstance = null;

/**
 * Returns a singleton database connection.
 * Creates the CallLogs table if it doesn't already exist.
 */
export const getDatabase = async () => {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    const db = await SQLite.openDatabase({
      name: DATABASE_NAME,
      location: 'default',
    });

    // Ensure the CallLogs table exists
    await db.executeSql(SQL_CREATE_CALL_LOGS);

    console.log('[TrueBite DB] Database initialized successfully');
    dbInstance = db;
    return db;
  } catch (error) {
    console.error('[TrueBite DB] Failed to initialize database:', error);
    throw error;
  }
};

/**
 * Closes the database connection gracefully.
 * Call this on app termination if needed.
 */
export const closeDatabase = async () => {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    console.log('[TrueBite DB] Database closed');
  }
};
