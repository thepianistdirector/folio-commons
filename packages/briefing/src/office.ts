import { strToU8, zipSync } from "fflate";
import { localReview } from "./operations.js";
import { readCopy, type Copy } from "./reader.js";

// The ZIP format stores local wall time. Never stamp the sender's clock on a shared edition.
const zipOptions = { mtime: new Date(2000, 0, 1) };
const ns = "http://schemas.openxmlformats.org";
const rel = ns + "/officeDocument/2006/relationships";
const mime = "application/vnd.openxmlformats-officedocument.";
const x = ns + "/spreadsheetml/2006/main";
const w = ns + "/wordprocessingml/2006/main";
const drawing = `xmlns:p="${ns}/presentationml/2006/main" xmlns:a="${ns}/drawingml/2006/main" xmlns:r="${rel}"`;
const xml = (text: string) => strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + text);
const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

type Part = [path: string, type: string, body: string, links?: [type: string, target: string][]];
function relations(links: [string, string][]) {
  return xml(`<Relationships xmlns="${ns}/package/2006/relationships">` +
    links.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${rel}/${type}" Target="${target}"/>`).join("") +
    "</Relationships>");
}

// Only generated parts and relative relationships. No imported templates, external links or original metadata.
function pack(main: Part, ...others: Part[]) {
  const files: Record<string, Uint8Array> = { "_rels/.rels": relations([["officeDocument", main[0]]]) };
  let types = `<Types xmlns="${ns}/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>`;
  for (const [path, type, body, links] of [main, ...others]) {
    types += `<Override PartName="/${path}" ContentType="${mime}${type}+xml"/>`;
    files[path] = xml(body);
    if (links) files[path.replace(/([^/]+)$/, "_rels/$1.rels")] = relations(links);
  }
  files["[Content_Types].xml"] = xml(types + "</Types>");
  return zipSync(files, zipOptions);
}

function model(copy: Copy, margins: number[]) {
  const text = (cell: string, value: string) => `<c r="${cell}" t="inlineStr"><is><t>${escape(value)}</t></is></c>`;
  const rows = copy.rows.map(({ rent, income }, i) => {
    const r = i + 2;
    return `<row r="${r}">${text("A" + r, "ABC"[i]!)}<c r="B${r}"><v>${rent}</v></c><c r="C${r}"><v>${income}</v></c>
      <c r="D${r}"><f>C${r}-B${r}</f><v>${margins[i]}</v></c></row>`;
  });
  return pack(["xl/workbook.xml", "spreadsheetml.sheet.main",
    `<workbook xmlns="${x}" xmlns:r="${rel}"><sheets><sheet name="Options" sheetId="1" r:id="rId1"/></sheets>
     <calcPr calcId="0" fullCalcOnLoad="1"/></workbook>`, [["worksheet", "worksheets/sheet1.xml"]]],
  ["xl/worksheets/sheet1.xml", "spreadsheetml.worksheet",
    `<worksheet xmlns="${x}"><cols><col min="1" max="4" width="18" customWidth="1"/></cols><sheetData>
     <row r="1">${text("A1", "Option")}${text("B1", "Rent")}${text("C1", "Income")}${text("D1", "Margin")}</row>
     ${rows.join("")}<row r="6">${text("A6", "Selected options only · " + copy.units)}</row>
     <row r="7">${text("A7", "Edition " + copy.edition)}</row></sheetData></worksheet>`]);
}

function memo(title: string, lines: string[]) {
  const para = (value: string, heading = false) => `<w:p><w:pPr><w:spacing w:after="180"/></w:pPr>
    <w:r><w:rPr>${heading ? "<w:b/>" : ""}<w:color w:val="${heading ? "144880" : "182E45"}"/>
    <w:sz w:val="${heading ? 38 : 24}"/></w:rPr><w:t>${escape(value)}</w:t></w:r></w:p>`;
  return pack(["word/document.xml", "wordprocessingml.document.main",
    `<w:document xmlns:w="${w}"><w:body>${para(title, true)}${lines.map(line => para(line)).join("")}
      <w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>`]);
}

const tree = `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>`;
const scheme = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];
const palette = ["142943", "FFFFFF", "19579B", "EBF3FF", "19579B", "19805B", "945009", "3956AB", "00878B", "9C4A69", "19579B", "653497"];
const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const font = '<a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/>';
const theme = `<a:theme xmlns:a="${ns}/drawingml/2006/main" name="Locations"><a:themeElements>
  <a:clrScheme name="Locations">${scheme.map((k, i) => `<a:${k}><a:srgbClr val="${palette[i]}"/></a:${k}>`).join("")}</a:clrScheme>
  <a:fontScheme name="Locations"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme>
  <a:fmtScheme name="Locations"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst>
  <a:lnStyleLst>${`<a:ln w="12700">${fill}</a:ln>`.repeat(3)}</a:lnStyleLst>
  <a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst>
  <a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

function deck(lines: string[]) {
  const shapes = lines.map((line, i) => {
    const size = i === 0 ? 3400 : i === lines.length - 1 ? 1400 : 2000;
    return `<p:sp><p:nvSpPr><p:cNvPr id="${i + 2}" name="Line ${i + 1}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
      <p:spPr><a:xfrm><a:off x="620000" y="${300000 + i * 885000}"/><a:ext cx="11000000" cy="830000"/></a:xfrm>
      <a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
      <p:txBody><a:bodyPr anchor="ctr"/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="${size}" b="${i === 0 ? 1 : 0}">
      <a:solidFill><a:srgbClr val="${i === 0 ? "19579B" : "142943"}"/></a:solidFill></a:rPr>
      <a:t>${escape(line)}</a:t></a:r></a:p></p:txBody></p:sp>`;
  }).join("");
  return pack(["ppt/presentation.xml", "presentationml.presentation.main",
    `<p:presentation ${drawing}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
     <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/>
     <p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    [["slideMaster", "slideMasters/slideMaster1.xml"], ["slide", "slides/slide1.xml"]]],
  ["ppt/slides/slide1.xml", "presentationml.slide",
    `<p:sld ${drawing}><p:cSld><p:spTree>${tree}${shapes}</p:spTree></p:cSld></p:sld>`,
    [["slideLayout", "../slideLayouts/slideLayout1.xml"]]],
  ["ppt/slideLayouts/slideLayout1.xml", "presentationml.slideLayout",
    `<p:sldLayout ${drawing} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${tree}</p:spTree></p:cSld></p:sldLayout>`,
    [["slideMaster", "../slideMasters/slideMaster1.xml"]]],
  ["ppt/slideMasters/slideMaster1.xml", "presentationml.slideMaster",
    `<p:sldMaster ${drawing}><p:cSld><p:spTree>${tree}</p:spTree></p:cSld>
     <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" ${scheme.slice(4).map(k => `${k}="${k}"`).join(" ")}/>
     <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    [["slideLayout", "../slideLayouts/slideLayout1.xml"], ["theme", "../theme/theme1.xml"]]],
  ["ppt/theme/theme1.xml", "theme", theme]);
}

export const officeLimits = "The chart becomes editable text. The sheet retains formulas, but the memo and slide are independent snapshots. Changes do not flow between files. Use reader.json for proposals.";

export function officePack(input: Copy) {
  const copy = readCopy(JSON.stringify(input));
  const { leader, margins, explanation } = localReview(copy);
  const title = leader === "None" ? "No positive margin" : "Margin leader · " + leader;
  const scope = "Selected options only · " + copy.units;
  const details = margins.map((n, i) => `Option ${"ABC"[i]}     ·     Margin ${n}     ·     Options!D${i + 2}`);
  const source = "Edition " + copy.edition;
  const link = "Change rent in column B of model.xlsx. Margin equals income less rent.";
  return zipSync({
    "model.xlsx": model(copy, margins),
    "brief.docx": memo(title, [scope, link, ...details, explanation, source]),
    "decision.pptx": deck([title, scope, ...details, explanation, source]),
    "reader.json": strToU8(JSON.stringify(copy, null, 2)),
    "losses.md": strToU8(`# Selected edition\n\n${source}\n\n${scope}\n\n${officeLimits}\n\n${link}\n\nOnly selected numbers and units are used. The memo and slide are generated again. Original wording, site names, notes, formatting and history are excluded.\n`),
  }, zipOptions);
}
