/**
 * TrueBite — Local SQLite Database Schema
 * 
 * This module defines the database structure and provides
 * initialization helpers for the local CallLogs table.
 * 
 * Table: CallLogs
 * ───────────────────────────────────────────────────────
 * Stores metadata for every unknown call intercepted
 * during an active delivery window.
 */

export const DATABASE_NAME = 'TrueBite.db';
export const DATABASE_VERSION = 1;

// ─── Table Name ────────────────────────────────────────
export const TABLE_CALL_LOGS = 'CallLogs';

// ─── Column Definitions ────────────────────────────────
export const COLUMNS = {
  ID: 'id',                       // INTEGER PRIMARY KEY AUTOINCREMENT
  PHONE_NUMBER: 'phone_number',   // TEXT — the unknown caller's number
  TIMESTAMP: 'timestamp',         // TEXT (ISO 8601) — when the call arrived
  TRIGGER_APP_NAME: 'trigger_app_name', // TEXT — app whose notification triggered the window (e.g. "Swiggy", "Amazon")
  CALL_STATUS: 'call_status',     // TEXT — one of: 'Accepted', 'Rejected', 'Missed'
  WINDOW_TYPE: 'window_type',     // TEXT — 'instant' or 'parcel' (which branch engine path)
};

// ─── Valid Call Status Values ──────────────────────────
export const CALL_STATUS = Object.freeze({
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  MISSED: 'Missed',
});

// ─── Valid Window Types ────────────────────────────────
export const WINDOW_TYPE = Object.freeze({
  INSTANT: 'instant',   // Quick-commerce: 30-min hyper-active window
  PARCEL: 'parcel',     // E-commerce: all-day window until 9 PM
});

// ─── CREATE TABLE SQL ──────────────────────────────────
export const SQL_CREATE_CALL_LOGS = `
  CREATE TABLE IF NOT EXISTS ${TABLE_CALL_LOGS} (
    ${COLUMNS.ID}                INTEGER PRIMARY KEY AUTOINCREMENT,
    ${COLUMNS.PHONE_NUMBER}      TEXT    NOT NULL,
    ${COLUMNS.TIMESTAMP}         TEXT    NOT NULL,
    ${COLUMNS.TRIGGER_APP_NAME}  TEXT    NOT NULL,
    ${COLUMNS.CALL_STATUS}       TEXT    NOT NULL CHECK(${COLUMNS.CALL_STATUS} IN ('${CALL_STATUS.ACCEPTED}', '${CALL_STATUS.REJECTED}', '${CALL_STATUS.MISSED}')),
    ${COLUMNS.WINDOW_TYPE}       TEXT    NOT NULL CHECK(${COLUMNS.WINDOW_TYPE} IN ('${WINDOW_TYPE.INSTANT}', '${WINDOW_TYPE.PARCEL}'))
  );
`;

// ─── INSERT SQL ────────────────────────────────────────
export const SQL_INSERT_CALL_LOG = `
  INSERT INTO ${TABLE_CALL_LOGS} (
    ${COLUMNS.PHONE_NUMBER},
    ${COLUMNS.TIMESTAMP},
    ${COLUMNS.TRIGGER_APP_NAME},
    ${COLUMNS.CALL_STATUS},
    ${COLUMNS.WINDOW_TYPE}
  ) VALUES (?, ?, ?, ?, ?);
`;

// ─── QUERY: All logs, newest first ─────────────────────
export const SQL_GET_ALL_LOGS = `
  SELECT * FROM ${TABLE_CALL_LOGS}
  ORDER BY ${COLUMNS.TIMESTAMP} DESC;
`;

// ─── QUERY: Today's logs ──────────────────────────────
export const SQL_GET_TODAY_LOGS = `
  SELECT * FROM ${TABLE_CALL_LOGS}
  WHERE date(${COLUMNS.TIMESTAMP}) = date('now', 'localtime')
  ORDER BY ${COLUMNS.TIMESTAMP} DESC;
`;

// ─── QUERY: Yesterday's logs ──────────────────────────
export const SQL_GET_YESTERDAY_LOGS = `
  SELECT * FROM ${TABLE_CALL_LOGS}
  WHERE date(${COLUMNS.TIMESTAMP}) = date('now', '-1 day', 'localtime')
  ORDER BY ${COLUMNS.TIMESTAMP} DESC;
`;
