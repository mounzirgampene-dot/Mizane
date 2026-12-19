// MIZANE TVA — lecture locale des fichiers CSV et XLSX (première feuille).
const MAX_FILE_SIZE = 12 * 1024 * 1024;
const MAX_UNCOMPRESSED_SIZE = 24 * 1024 * 1024;
const decoder = new TextDecoder();

export function parseVatCsv(source) {
  const text = String(source || "").replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] || "";
  const delimiter = [",", ";", "\t"].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === delimiter && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some(value => String(value).trim())) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell);
  if (row.some(value => String(value).trim())) rows.push(row);
  if (rows.length < 2) return [];
  const headers = rows[0].map(value => String(value).trim().replace(/^"|"$/g, ""));
  return rows.slice(1).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
}

function xmlText(value) {
  return String(value || "").replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, entity) => {
    const key = entity.toLowerCase();
    if (key === "amp") return "&";
    if (key === "lt") return "<";
    if (key === "gt") return ">";
    if (key === "quot") return '"';
    if (key === "apos") return "'";
    if (key.startsWith("#x")) return String.fromCodePoint(parseInt(key.slice(2), 16));
    if (key.startsWith("#")) return String.fromCodePoint(parseInt(key.slice(1), 10));
    return whole;
  });
}
function columnIndex(reference) {
  const letters = String(reference || "").replace(/[0-9]/g, "").toUpperCase();
  let value = 0;
  for (const char of letters) value = value * 26 + char.charCodeAt(0) - 64;
  return Math.max(0, value - 1);
}
function excelDate(value) {
  const serial = Number(value);
  if (!Number.isFinite(serial) || serial < 1 || serial > 100000) return value;
  const date = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000));
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}
function parseAttributes(value) {
  const attributes = {};
  for (const match of String(value || "").matchAll(/([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g)) attributes[match[1]] = xmlText(match[2]);
  return attributes;
}
function tagValue(xml, tag) {
  const match = String(xml || "").match(new RegExp("<" + tag + "\\b[^>]*>([\\s\\S]*?)<\\/" + tag + ">", "i"));
  return match ? xmlText(match[1].replace(/<[^>]+>/g, "")) : "";
}
async function unzipEntries(fileBytes) {
  const view = new DataView(fileBytes.buffer, fileBytes.byteOffset, fileBytes.byteLength);
  let end = -1;
  const lower = Math.max(0, fileBytes.length - 65557);
  for (let i = fileBytes.length - 22; i >= lower; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error("Le fichier XLSX n'est pas une archive ZIP valide.");
  const entryCount = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true);
  const entries = new Map();
  let totalSize = 0;
  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error("Structure XLSX invalide.");
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(fileBytes.subarray(cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength + extraLength + commentLength;
    if (!name || name.endsWith("/")) continue;
    if (uncompressedSize > MAX_UNCOMPRESSED_SIZE) throw new Error("Le contenu décompressé dépasse la limite autorisée.");
    totalSize += uncompressedSize;
    if (totalSize > MAX_UNCOMPRESSED_SIZE) throw new Error("Le classeur est trop volumineux après décompression.");
    if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error("Entrée XLSX invalide.");
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = fileBytes.subarray(dataStart, dataStart + compressedSize);
    let content;
    if (method === 0) content = compressed;
    else if (method === 8) {
      if (typeof DecompressionStream !== "function") throw new Error("Ce navigateur ne permet pas de décompresser les fichiers XLSX. Enregistrez le classeur au format CSV.");
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      content = new Uint8Array(await new Response(stream).arrayBuffer());
    } else throw new Error("Méthode de compression XLSX non prise en charge.");
    if (content.byteLength !== uncompressedSize) throw new Error("Taille XLSX incohérente.");
    entries.set(name, decoder.decode(content));
  }
  return entries;
}

function parseSheetRows(sheet, sharedStrings) {
  const rows = [];
  for (const rowMatch of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const values = [];
    for (const cellMatch of rowMatch[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/g)) {
      const attrs = parseAttributes(cellMatch[1] || cellMatch[3]);
      const index = columnIndex(attrs.r), cellXml = cellMatch[2] || "", raw = tagValue(cellXml, "v");
      let value = raw;
      if (attrs.t === "s") value = sharedStrings[Number(raw)] ?? "";
      else if (attrs.t === "inlineStr") value = [...cellXml.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(item => xmlText(item[1])).join("");
      else if (attrs.t === "b") value = raw === "1";
      values[index] = value;
    }
    rows.push(values);
  }
  if (rows.length < 2) return [];
  const headers = (rows[0] || []).map(value => String(value ?? "").trim());
  return rows.slice(1).filter(row => row.some(value => String(value ?? "").trim() !== "")).map(row => {
    const record = {};
    headers.forEach((header, index) => {
      if (!header) return;
      const value = row[index] ?? "";
      record[header] = /date|jour|date_facture|invoice_date/i.test(header) && typeof value === "string" && /^\d+(\.\d+)?$/.test(value) ? excelDate(value) : value;
    });
    return record;
  });
}
export async function parseVatXlsxSheets(file) {
  if (!file || typeof file.arrayBuffer !== "function") throw new Error("Fichier XLSX invalide.");
  if (file.size > MAX_FILE_SIZE) throw new Error("Le fichier XLSX dépasse 12 Mo.");
  const bytes = new Uint8Array(await file.arrayBuffer()), entries = await unzipEntries(bytes);
  const workbook = entries.get("xl/workbook.xml"), rels = entries.get("xl/_rels/workbook.xml.rels");
  if (!workbook) {
    const fallback = entries.get("xl/worksheets/sheet1.xml");
    if (!fallback) throw new Error("Structure du classeur XLSX invalide.");
    const sharedXmlFallback = entries.get("xl/sharedStrings.xml") || "";
    const stringsFallback = [...sharedXmlFallback.matchAll(/<si\\b[^>]*>([\\s\\S]*?)<\\/si>/g)].map(match =>
      [...match[1].matchAll(/<t\\b[^>]*>([\\s\\S]*?)<\\/t>/g)].map(item => xmlText(item[1])).join(""));
    return [{ name: "Feuille 1", rows: parseSheetRows(fallback, stringsFallback) }];
  }
  const sharedXml = entries.get("xl/sharedStrings.xml") || "";
  const sharedStrings = [...sharedXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(match =>
    [...match[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(item => xmlText(item[1])).join(""));
  const targets = new Map();
  for (const match of (rels || "").matchAll(/<Relationship\b([^>]*)\/?\s*>/g)) {
    const a = parseAttributes(match[1]); if (a.Id && a.Target) targets.set(a.Id, a.Target);
  }
  const sheets = [];
  for (const match of workbook.matchAll(/<sheet\b([^>]*)\/?\s*>/g)) {
    const a = parseAttributes(match[1]), target = targets.get(a["r:id"]);
    if (!target) continue;
    const rawPath = target.startsWith("/") ? target.slice(1) : "xl/" + target;
    const pathParts = [];
    for (const part of rawPath.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") pathParts.pop(); else pathParts.push(part);
    }
    const path = pathParts.join("/");
    const xml = entries.get(path);
    if (!xml) continue;
    sheets.push({ name: a.name || "Feuille " + (sheets.length + 1), rows: parseSheetRows(xml, sharedStrings) });
  }
  if (!sheets.length) {
    const fallback = entries.get("xl/worksheets/sheet1.xml");
    if (fallback) sheets.push({ name: "Feuille 1", rows: parseSheetRows(fallback, sharedStrings) });
  }
  return sheets;
}
export async function parseVatXlsx(file) {
  const sheets = await parseVatXlsxSheets(file);
  return sheets[0]?.rows || [];
}

export async function parseVatFile(file, { allSheets = false } = {}) {
  const name = String(file?.name || "").toLowerCase();
  if (name.endsWith(".csv")) { const rows = parseVatCsv(await file.text()); return allSheets ? [{ name: "CSV", rows }] : rows; }
  if (name.endsWith(".xlsx")) return allSheets ? parseVatXlsxSheets(file) : parseVatXlsx(file);
  throw new Error("Format non pris en charge. Utilisez un fichier CSV ou XLSX.");
}
