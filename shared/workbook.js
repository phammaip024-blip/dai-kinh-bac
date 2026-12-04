const utf8 = new TextEncoder();
const xmlText = new TextDecoder('utf-8',{fatal:true});
const xmlEsc = value => String(value ?? '').replace(/[<>&"']/g, ch => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[ch]);
const xmlUnesc = value => value.replace(/&(?:#x([0-9a-f]+)|#([0-9]+)|(amp|lt|gt|quot|apos));/gi, (src,hex,decimal,key) => {
  if (key) return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[key.toLowerCase()] ?? src;
  const point = hex ? parseInt(hex,16) : Number(decimal);
  return point <= 0x10ffff ? String.fromCodePoint(point) : '';
});
const crcTable = Array.from({length:256},(_,index) => {
  let value=index;
  for (let i=0;i<8;i++) value=value&1 ? 0xedb88320^(value>>>1) : value>>>1;
  return value>>>0;
});
function crc32(bytes) {
  let crc=0xffffffff;
  for (const byte of bytes) crc=(crc>>>8)^crcTable[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}
function zipBlock(size, fields) {
  const data = new Uint8Array(size);
  const view = new DataView(data.buffer);
  for (const [offset,value,long] of fields) {
    if (long) view.setUint32(offset,value,true);
    else view.setUint16(offset,value,true);
  }
  return data;
}
function archiveXml(files) {
  let offset=0, centralLength=0;
  const blocks=[], central=[];
  for (const [path,source] of Object.entries(files)) {
    const name=utf8.encode(path), body=utf8.encode(source), crc=crc32(body);
    const local=zipBlock(30,[[0,0x04034b50,true],[4,20],[14,crc,true],[18,body.length,true],[22,body.length,true],[26,name.length]]);
    blocks.push(local,name,body);
    central.push(zipBlock(46,[[0,0x02014b50,true],[4,20],[6,20],[16,crc,true],[20,body.length,true],[24,body.length,true],[28,name.length],[42,offset,true]]),name);
    centralLength+=46+name.length;
    offset+=30+name.length+body.length;
  }
  const count=central.length/2;
  return new Blob([...blocks,...central,zipBlock(22,[[0,0x06054b50,true],[8,count],[10,count],[12,centralLength,true],[16,offset,true]])],{
    type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}
function sheetColumn(index) {
  let result='';
  for (let i=index+1;i>0;i=Math.floor((i-1)/26)) result=String.fromCharCode(65+(i-1)%26)+result;
  return result;
}
function sheetRowsXml(table) {
  return table.map((row,i) => '<row r="'+(i+1)+'">'+row.map((value,j) => {
    const address=sheetColumn(j)+(i+1);
    return typeof value === 'number' && Number.isFinite(value) ? '<c r="'+address+'"><v>'+value+'</v></c>' :
      '<c r="'+address+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEsc(value)+'</t></is></c>';
  }).join('')+'</row>').join('');
}
function makeWorkbook(input) {
  const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const space='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
  const multiSheet=Array.isArray(input) && input.length && !Array.isArray(input[0]) && typeof input[0] === 'object' && Array.isArray(input[0].rows);
  const sheets=multiSheet ? input : [{name:'Dai Kinh Bac',rows:input}];
  const files={
    '[Content_Types].xml':head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
      sheets.map((_,i) => '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
    '_rels/.rels':head+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':head+'<workbook xmlns="'+space+'" xmlns:r="'+rel+'"><sheets>'+
      sheets.map((item,i) => '<sheet name="'+xmlEsc(item.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
    'xl/_rels/workbook.xml.rels':head+'<Relationships xmlns="'+pkg+'">'+
      sheets.map((_,i) => '<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'
  };
  sheets.forEach((item,i) => {
    files['xl/worksheets/sheet'+(i+1)+'.xml']=head+'<worksheet xmlns="'+space+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>'+sheetRowsXml(item.rows)+'</sheetData></worksheet>';
  });
  return archiveXml(files);
}

function attributes(value) {
  return Object.fromEntries([...value.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([,key,text]) => [key,xmlUnesc(text)]));
}
function allText(content) {
  return [...content.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(match => xmlUnesc(match[1])).join('');
}
function zipEntries(input) {
  const view = new DataView(input.buffer,input.byteOffset,input.byteLength);
  const word = offset => view.getUint16(offset,true);
  const long = offset => view.getUint32(offset,true);
  let end=input.length-22;
  const lowest=Math.max(0,end-65535);
  for (;end>=lowest && long(end)!==0x06054b50;end--) {}
  if (end<lowest || word(end+10)>250) throw new Error('Tệp Excel không hợp lệ.');
  const map = new Map();
  for (let cursor=long(end+16), index=0;index<word(end+10);index++) {
    if (long(cursor)!==0x02014b50) throw new Error('Không đọc được cấu trúc Excel.');
    const nameLen=word(cursor+28);
    const name=xmlText.decode(input.slice(cursor+46,cursor+46+nameLen));
    const offset=long(cursor+42);
    if (long(offset)!==0x04034b50) throw new Error('Không đọc được dữ liệu Excel.');
    const start=offset+30+word(offset+26)+word(offset+28), size=long(cursor+20);
    if (start+size>input.length) throw new Error('Tệp Excel bị thiếu dữ liệu.');
    map.set(name,{method:word(cursor+10),flags:word(cursor+8),crc:long(cursor+16),expected:long(cursor+24),data:input.subarray(start,start+size)});
    cursor+=46+nameLen+word(cursor+30)+word(cursor+32);
  }
  return map;
}
async function unarchiveXml(entry) {
  if (!entry) return '';
  if (entry.expected>2600000 || entry.flags&1 || ![0,8].includes(entry.method)) throw new Error('Tệp Excel được mã hóa hoặc vượt giới hạn giải nén.');
  let bytes=entry.data;
  if (entry.method===8) {
    const reader=new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks=[];
    let length=0;
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      length+=value.length;
      if (length>entry.expected || length>2600000) {
        await reader.cancel();
        throw new Error('Dữ liệu Excel vượt giới hạn giải nén.');
      }
      chunks.push(value);
    }
    bytes=new Uint8Array(length);
    let offset=0;
    for (const part of chunks) {
      bytes.set(part,offset);
      offset+=part.length;
    }
  }
  if (bytes.length!==entry.expected || crc32(bytes)!==entry.crc) throw new Error('Không đọc được dữ liệu Excel.');
  return xmlText.decode(bytes);
}
function sheetDate(value,use1904) {
  if (!/^\d{1,6}(?:\.\d+)?$/.test(value)) return value;
  const days=Math.floor(Number(value));
  if (days<1 || days>75000) return value;
  return new Date(Date.UTC(use1904?1904:1899,use1904?0:11,use1904?1:30)+days*86400000).toISOString().slice(0,10);
}
const dateHeadingNames=['ngayban','ngaydat','ngaydonhang','receiptdate','issuedate','stocktakingdate','stockdate'];
function sheetXmlToCsv(source,strings,use1904) {
  if (!source) return '';
  const table=[];
  let dateColumns=[];
  let width=0;
  const rowPattern=/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
  const cellPattern=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  const headingKey=value => String(value ?? '').trim().toLowerCase();
  for (const match of source.matchAll(rowPattern)) {
    const row=[];
    for (const cell of (match[2]??'').matchAll(cellPattern)) {
      const info=attributes(cell[1]);
      const column=info.r?.match(/^[A-Z]+/)?.[0] ?? '';
      const index=column ? [...column].reduce((sum,char) => sum*26+char.charCodeAt(0)-64,0)-1 : row.length;
      const content=cell[2]??'';
      if (index>80) {
        if (content) throw new Error('Tệp có quá nhiều cột. Hãy sử dụng tệp mẫu.');
        continue;
      }
      let value=xmlUnesc(content.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1]??'');
      if (info.t==='s' && value) value=strings[Number(value)]??'';
      if (info.t==='inlineStr') value=allText(content);
      if (dateColumns.includes(index) && (!info.t || info.t==='n')) value=sheetDate(value,use1904);
      row[index]=value;
    }
    if (!row.some(Boolean)) continue;
    if (!table.length) {
      dateColumns=row.map((value,index) => dateHeadingNames.includes(headingKey(value)) ? index : -1).filter(index => index>=0);
      width=row.findLastIndex(Boolean)+1;
    }
    const limit=Math.max(width,row.findLastIndex(Boolean)+1);
    table.push(Array.from({length:limit},(_,index) => row[index]??''));
    if (table.length>1001) throw new Error('Mỗi tệp được nhập tối đa 1.000 dòng.');
  }
  return table.map(row => row.map(value => '"'+value.replaceAll('"','""')+'"').join(',')).join('\n');
}
async function workbookSheetList(entries) {
  const [workbook,relations]=await Promise.all(['xl/workbook.xml','xl/_rels/workbook.xml.rels'].map(name => unarchiveXml(entries.get(name))));
  const relationMap=new Map([...relations.matchAll(/<Relationship\s([^>]*)\/?\s*>/g)].map(match => attributes(match[1])).map(item => [item.Id,item.Target]));
  const sheets=[...workbook.matchAll(/<sheet\s([^>]*)\/?\s*>/g)].map(match => attributes(match[1]));
  const use1904=/date1904="(?:1|true)"/i.test(workbook);
  return {use1904,sheets:sheets.map(sheet => {
    const target=relationMap.get(sheet['r:id'])?.replace(/^\//,'') ?? '';
    const path=target ? (target.startsWith('xl/') ? target : 'xl/'+target) : '';
    return {name:sheet.name??'',path};
  })};
}
async function readWorkbook(input) {
  const entries=zipEntries(input);
  const [{use1904,sheets},shared]=await Promise.all([workbookSheetList(entries),unarchiveXml(entries.get('xl/sharedStrings.xml'))]);
  const path=sheets[0]?.path || 'xl/worksheets/sheet1.xml';
  const source=await unarchiveXml(entries.get(path));
  if (!source) throw new Error('Không tìm thấy trang tính bán hàng.');
  const strings=[...shared.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(match => allText(match[1]));
  return sheetXmlToCsv(source,strings,use1904);
}
async function readWorkbookSheets(input) {
  const entries=zipEntries(input);
  const [{use1904,sheets},shared]=await Promise.all([workbookSheetList(entries),unarchiveXml(entries.get('xl/sharedStrings.xml'))]);
  const strings=[...shared.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(match => allText(match[1]));
  const result=new Map();
  for (const sheet of sheets) {
    if (!sheet.path) continue;
    const source=await unarchiveXml(entries.get(sheet.path));
    result.set(sheet.name,sheetXmlToCsv(source,strings,use1904));
  }
  return result;
}
