const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const pdfPath = process.argv[2];

if (!pdfPath) {
  console.error("Usage: node tools/extract-pdf-text.js <pdf-path>");
  process.exit(1);
}

const data = fs.readFileSync(pdfPath);
const source = data.toString("latin1");

function decodeLiteralString(input) {
  let result = "";
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];

    if (char !== "\\") {
      result += char;
      continue;
    }

    const next = input[i + 1];
    if (next === undefined) {
      break;
    }

    if (/[0-7]/.test(next)) {
      let octal = next;
      let consumed = 1;
      while (consumed < 3 && /[0-7]/.test(input[i + 1 + consumed] || "")) {
        octal += input[i + 1 + consumed];
        consumed += 1;
      }
      result += String.fromCharCode(parseInt(octal, 8));
      i += consumed;
      continue;
    }

    const escapes = {
      n: "\n",
      r: "\r",
      t: "\t",
      b: "\b",
      f: "\f",
      "(": "(",
      ")": ")",
      "\\": "\\",
    };

    result += escapes[next] ?? next;
    i += 1;
  }

  return result;
}

function decodePdfTextArray(content) {
  let output = "";

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];

    if (char === "(") {
      let depth = 1;
      let buffer = "";
      index += 1;

      while (index < content.length && depth > 0) {
        const current = content[index];

        if (current === "\\" && index + 1 < content.length) {
          buffer += current + content[index + 1];
          index += 2;
          continue;
        }

        if (current === "(") {
          depth += 1;
        } else if (current === ")") {
          depth -= 1;
          if (depth === 0) {
            break;
          }
        }

        buffer += current;
        index += 1;
      }

      output += decodeLiteralString(buffer);
      continue;
    }

    if (char === "<") {
      const end = content.indexOf(">", index + 1);
      if (end !== -1) {
        const hex = content.slice(index + 1, end).replace(/\s+/g, "");
        for (let pointer = 0; pointer < hex.length; pointer += 4) {
          const code = parseInt(hex.slice(pointer, pointer + 4), 16);
          if (!Number.isNaN(code)) {
            output += String.fromCharCode(code);
          }
        }
        index = end;
      }
    }
  }

  return output;
}

const streamRegex = /stream\r?\n/g;
const pages = [];
let match;

while ((match = streamRegex.exec(source)) !== null) {
  let start = match.index + match[0].length;
  let end = source.indexOf("endstream", start);
  if (end === -1) {
    break;
  }

  while (end > start && /\s/.test(source[end - 1])) {
    end -= 1;
  }

  const chunk = data.slice(start, end);

  let inflated;
  try {
    inflated = zlib.inflateSync(chunk).toString("latin1");
  } catch {
    continue;
  }

  if (!/(Tj|TJ)/.test(inflated)) {
    continue;
  }

  const lines = [];
  const textRegex = /\[(.*?)\]\s*TJ|\((?:\\.|[^\\])*?\)\s*Tj/g;
  let textMatch;

  while ((textMatch = textRegex.exec(inflated)) !== null) {
    if (textMatch[1] !== undefined) {
      lines.push(decodePdfTextArray(textMatch[1]));
      continue;
    }

    const literal = textMatch[0].replace(/\s*Tj$/, "");
    lines.push(decodePdfTextArray(literal));
  }

  pages.push(lines.join(""));
}

const output = pages
  .map((page, index) => `--- PAGE ${index + 1} ---\n${page}`)
  .join("\n\n");

console.log(output);
