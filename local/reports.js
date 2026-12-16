import write from "write-excel-file/browser";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
export async function download(type, rows, name) {
  if (type === "excel")
    return write(
      rows.map((row) => row.map((value) => ({ value }))),
      { columns: [18, 29, 24, 22, 21, 18, 21, 21].map((width) => ({ width })) },
    ).toFile(name + ".xlsx");
  const doc = new jsPDF({ orientation: "landscape" });
  doc.text("MarmitaGestor | Relatório", 14, 14);
  autoTable(doc, {
    body: rows,
    startY: 20,
    styles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [235, 246, 240] },
  });
  doc.save(name + ".pdf");
}
