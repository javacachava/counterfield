/** Generate a local PDF using an embedded, licensed font; no remote service is involved. */
export async function exportPdf(title:string,lines:string[],filename:string){
 const [{jsPDF},response]=await Promise.all([import('jspdf'),fetch(`${import.meta.env.BASE_URL}assets/dejavu-pdf.ttf`)]);
 if(!response.ok)throw Error('PDF font unavailable');
 const bytes=new Uint8Array(await response.arrayBuffer());let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
 const doc=new jsPDF({unit:'mm',format:'a4',putOnlyUsedFonts:true});doc.addFileToVFS('DejaVuSubset.ttf',btoa(binary));doc.addFont('DejaVuSubset.ttf','DejaVuSubset','normal');doc.setFont('DejaVuSubset','normal');
 doc.setFontSize(17);doc.text(title,18,22);doc.setFontSize(10);let y=34;
 for(const line of lines){const wrapped=doc.splitTextToSize(line||' ',174) as string[];for(const part of wrapped){if(y>278){doc.addPage();doc.setFont('DejaVuSubset','normal');y=20}doc.text(part,18,y);y+=6}}
 doc.save(filename);
}
