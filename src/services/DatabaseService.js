/**
 * TrueBite — Database Service
 * 
 * Provides Javascript-side abstractions to query the local SQLite
 * CallLogs history database for the Truecaller-style dashboard.
 */

import { getDatabase } from '../database';
import { 
  TABLE_CALL_LOGS, 
  COLUMNS, 
  SQL_GET_ALL_LOGS, 
  SQL_GET_TODAY_LOGS, 
  SQL_GET_YESTERDAY_LOGS,
  SQL_INSERT_CALL_LOG
} from '../database/schema';

class DatabaseService {
  /**
   * Fetch all logged delivery calls.
   * @returns {Promise<Array>} List of call logs
   */
  async getAllLogs() {
    try {
      const db = await getDatabase();
      const [results] = await db.executeSql(SQL_GET_ALL_LOGS);
      const logs = [];
      for (let i = 0; i < results.rows.length; i++) {
        logs.push(results.rows.item(i));
      }
      return logs;
    } catch (error) {
      console.error('[TrueBite DB Service] Failed to get all logs:', error);
      return [];
    }
  }

  /**
   * Fetch calls logged today.
   * @returns {Promise<Array>} List of call logs from today
   */
  async getTodayLogs() {
    try {
      const db = await getDatabase();
      const [results] = await db.executeSql(SQL_GET_TODAY_LOGS);
      const logs = [];
      for (let i = 0; i < results.rows.length; i++) {
        logs.push(results.rows.item(i));
      }
      return logs;
    } catch (error) {
      console.error('[TrueBite DB Service] Failed to get today\'s logs:', error);
      return [];
    }
  }

  /**
   * Fetch calls logged yesterday.
   * @returns {Promise<Array>} List of call logs from yesterday
   */
  async getYesterdayLogs() {
    try {
      const db = await getDatabase();
      const [results] = await db.executeSql(SQL_GET_YESTERDAY_LOGS);
      const logs = [];
      for (let i = 0; i < results.rows.length; i++) {
        logs.push(results.rows.item(i));
      }
      return logs;
    } catch (error) {
      console.error('[TrueBite DB Service] Failed to get yesterday\'s logs:', error);
      return [];
    }
  }

  /**
   * Insert a mock call log manually (useful for developer testing/mocking).
   */
  async insertLog(phoneNumber, triggerAppName, callStatus, windowType) {
    try {
      const db = await getDatabase();
      const isoTimestamp = new Date().toISOString();
      await db.executeSql(SQL_INSERT_CALL_LOG, [
        phoneNumber,
        isoTimestamp,
        triggerAppName,
        callStatus,
        windowType
      ]);
      console.log('[TrueBite DB Service] Call log inserted successfully.');
      return true;
    } catch (error) {
      console.error('[TrueBite DB Service] Failed to insert log:', error);
      return false;
    }
  }

  /**
   * Clear all call logs from the database.
   */
  async clearAllLogs() {
    try {
      const db = await getDatabase();
      await db.executeSql(`DELETE FROM ${TABLE_CALL_LOGS};`);
      console.log('[TrueBite DB Service] All call logs cleared.');
      return true;
    } catch (error) {
      console.error('[TrueBite DB Service] Failed to clear logs:', error);
      return false;
    }
  }
}

export default new DatabaseService();
