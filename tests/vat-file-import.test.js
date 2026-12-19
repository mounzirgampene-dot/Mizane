import { strict as assert } from "node:assert";
import { parseVatCsv, parseVatXlsx, parseVatXlsxSheets, parseVatFile } from "../js/vat-file-import.js";

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function storedZip(entries) {
  const localParts = [], centralParts = [];
  let offset = 0;
  for (const [name, source] of Object.entries(entries)) {
    const nameBytes = Buffer.from(name);
    const data = Buffer.from(source);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    const localPart = Buffer.concat([local, nameBytes, data]);
    localParts.push(localPart);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(Buffer.concat([central, nameBytes]));
    offset += localPart.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(centralParts.length, 8);
  end.writeUInt16LE(centralParts.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, ...centralParts, end]);
}

const csv = parseVatCsv('direction;date;reference;currency;baseAmount;taxRate\nsales;2026-12-01;FAC-CSV-1;MAD;1000;20');
assert.equal(csv.length, 1);
assert.equal(csv[0].direction, "sales");
assert.equal(csv[0].baseAmount, "1000");

const shared = [
  "direction","date","reference","currency","baseAmount","taxRate","taxCode","taxDeductible",
  "sales","FAC-XLSX-1","MAD","MA_VAT_STANDARD","true",
];
const sharedXml = '<?xml version="1.0"?><sst>' + shared.map(value => "<si><t>" + value + "</t></si>").join("") + "</sst>";
const sheetXml = '<?xml version="1.0"?><worksheet><sheetData>' +
  '<row r="1">' + shared.slice(0, 8).map((_, index) => '<c r="' + String.fromCharCode(65 + index) + '1" t="s"><v>' + index + '</v></c>').join("") + '</row>' +
  '<row r="2">' +
  '<c r="A2" t="s"><v>8</v></c><c r="B2"><v>46000</v></c><c r="C2" t="s"><v>9</v></c>' +
  '<c r="D2" t="s"><v>10</v></c><c r="E2"><v>1000</v></c><c r="F2"><v>20</v></c>' +
  '<c r="G2" t="s"><v>11</v></c><c r="H2" t="s"><v>12</v></c></row>' +
  '</sheetData></worksheet>';
const zip = storedZip({ "xl/sharedStrings.xml": sharedXml, "xl/worksheets/sheet1.xml": sheetXml });
const blob = new Blob([zip], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
const xlsxRows = await parseVatXlsx(blob);
assert.equal(xlsxRows.length, 1);
assert.equal(xlsxRows[0].direction, "sales");
assert.equal(xlsxRows[0].reference, "FAC-XLSX-1");
assert.equal(xlsxRows[0].taxCode, "MA_VAT_STANDARD");
assert.match(xlsxRows[0].date, /^\d{4}-\d{2}-\d{2}$/);
const namedFile = { name: "vat.xlsx", size: blob.size, arrayBuffer: () => blob.arrayBuffer() };
assert.equal((await parseVatFile(namedFile)).length, 1);
await assert.rejects(() => parseVatFile({ name: "vat.xls" }), /CSV ou XLSX/);


const multiWorkbook=storedZip({
 "xl/workbook.xml":'<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Ventes" sheetId="1" r:id="rId1"/><sheet name="Achats" sheetId="2" r:id="rId2"/></sheets></workbook>',
 "xl/_rels/workbook.xml.rels":'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
 "xl/worksheets/sheet1.xml":'<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>reference</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>FAC-MULTI</t></is></c></row></sheetData></worksheet>',
 "xl/worksheets/sheet2.xml":'<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>reference</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>ACH-MULTI</t></is></c></row></sheetData></worksheet>'
});
const multiFile=new Blob([multiWorkbook],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
const sheets=await parseVatXlsxSheets(multiFile);
assert.equal(sheets.length,2);assert.equal(sheets[0].name,"Ventes");assert.equal(sheets[0].rows[0].reference,"FAC-MULTI");
assert.equal(sheets[1].name,"Achats");assert.equal(sheets[1].rows[0].reference,"ACH-MULTI");
const allSheets=await parseVatFile({name:"multi.xlsx",size:multiFile.size,arrayBuffer:()=>multiFile.arrayBuffer()},{allSheets:true});
assert.equal(allSheets.length,2);

console.log("MIZANE TVA — lecture CSV/XLSX multi-feuilles, cellules et dates Excel : OK");
