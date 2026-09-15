import fs from "node:fs";
import XLSX from "xlsx";

const workbook = XLSX.read(fs.readFileSync(process.argv[2]), { type: "buffer", raw: false });
const summary = workbook.SheetNames.map((name) => {
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: "" });
  const dataRows = rows.slice(1);
  const attendanceRows = dataRows.filter((row) => String(row[1] ?? "").trim() || String(row[2] ?? "").trim());
  return { name, rowCount: dataRows.length, attendanceRows: attendanceRows.length, first: dataRows[0], last: dataRows.at(-1) };
});
console.log(JSON.stringify(summary, null, 2));
