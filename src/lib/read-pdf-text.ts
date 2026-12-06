/**
 * The text of a PDF, a line per row of text, read in the browser with pdf.js
 * (loaded only when a file is chosen). Items on the same row are joined left to
 * right, with a wide gap kept as three spaces so columns stay apart.
 */
export async function readPdfText(file: File): Promise<string> {
  const [pdfjs, { default: PdfWorker }, data] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker"),
    file.arrayBuffer()
  ])
  const worker = new PdfWorker()
  pdfjs.GlobalWorkerOptions.workerPort = worker
  const pdf = await pdfjs.getDocument({ data }).promise
  const lines: string[] = []
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    // getTextContent uses `for await` over a stream, which Safari lacks, so
    // drain the stream by hand.
    const reader = page.streamTextContent().getReader()
    const items: { str: string; x: number; y: number; w: number }[] = []
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      for (const i of r.value.items) {
        if ("str" in i && i.str.trim())
          items.push({
            str: i.str,
            x: i.transform[4],
            y: i.transform[5],
            w: i.width
          })
      }
    }
    const rows: (typeof items)[] = []
    for (const item of items.sort((a, b) => b.y - a.y || a.x - b.x)) {
      const row = rows.find((r) => Math.abs(r[0].y - item.y) < 3)
      if (row) row.push(item)
      else rows.push([item])
    }
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x)
      let text = ""
      let end = -Infinity
      for (const item of row) {
        const gap = item.x - end
        text += !text
          ? item.str
          : gap > 12
            ? `   ${item.str}`
            : gap > 1
              ? ` ${item.str}`
              : item.str
        end = item.x + item.w
      }
      lines.push(text)
    }
  }
  worker.terminate()
  return lines.join("\n")
}
