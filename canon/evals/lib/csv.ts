/*
 * A CSV file that a spreadsheet program opens as it is: a byte order mark so Excel reads
 * UTF-8, CRLF line ends, and every cell quoted (an answer holds commas and line breaks).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type Row = Record<string, string>;

const BYTE_ORDER_MARK = "﻿";

const cell = (text: string) => `"${text.replaceAll('"', '""')}"`;

export function toCsv(columns: string[], rows: Row[]): string {
  const lines = [columns, ...rows.map((row) => columns.map((column) => row[column] ?? ""))];
  return BYTE_ORDER_MARK + lines.map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function writeCsv(path: string, columns: string[], rows: Row[]): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, toCsv(columns, rows));
}
