/** Bounded container/header validation before persisting a product image. No executable SVG. */
export function imageInfo(
  b: Buffer,
): { mime: string; extension: string; width: number; height: number } | null {
  let width = 0,
    height = 0,
    mime = "",
    extension = "";
  if (b.length >= 33 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    let offset = 8,
      data = false,
      ended = false,
      header = false;
    while (offset + 12 <= b.length) {
      const length = b.readUInt32BE(offset),
        kind = b.toString("ascii", offset + 4, offset + 8);
      if (length > b.length - offset - 12) return null;
      if (!header) {
        if (kind !== "IHDR" || length !== 13) return null;
        width = b.readUInt32BE(offset + 8);
        height = b.readUInt32BE(offset + 12);
        header = true;
      }
      if (kind === "acTL") return null;
      if (kind === "IDAT") data = true;
      offset += length + 12;
      if (kind === "IEND") {
        if (length !== 0 || offset !== b.length) return null;
        ended = true;
        break;
      }
    }
    if (!data || !ended) return null;
    mime = "image/png";
    extension = "png";
  } else if (
    b.length >= 12 &&
    b[0] === 255 &&
    b[1] === 216 &&
    b[b.length - 2] === 255 &&
    b[b.length - 1] === 217
  ) {
    let offset = 2;
    while (offset + 4 <= b.length) {
      if (b[offset++] !== 255) return null;
      while (b[offset] === 255) offset++;
      if (offset >= b.length) return null;
      const marker = b.readUInt8(offset++);
      if (marker === 218 || marker === 217) break;
      if (marker === 1 || (marker >= 208 && marker <= 215)) continue;
      if (offset + 2 > b.length) return null;
      const length = b.readUInt16BE(offset);
      if (length < 2 || offset + length > b.length) return null;
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker)) {
        if (length < 8) return null;
        height = b.readUInt16BE(offset + 3);
        width = b.readUInt16BE(offset + 5);
      }
      offset += length;
    }
    mime = "image/jpeg";
    extension = "jpg";
  } else if (
    b.length >= 26 &&
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP" &&
    b.readUInt32LE(4) + 8 === b.length
  ) {
    let offset = 12;
    while (offset + 8 <= b.length) {
      const kind = b.toString("ascii", offset, offset + 4),
        length = b.readUInt32LE(offset + 4),
        start = offset + 8;
      if (start + length > b.length) return null;
      if (kind === "VP8X" && length >= 10) {
        if ((b[start]! & 2) !== 0) return null;
        width = b.readUIntLE(start + 4, 3) + 1;
        height = b.readUIntLE(start + 7, 3) + 1;
      } else if (kind === "VP8L" && length >= 5 && b[start] === 47) {
        const packed = b.readUInt32LE(start + 1);
        width = (packed & 16383) + 1;
        height = ((packed >>> 14) & 16383) + 1;
      } else if (
        kind === "VP8 " &&
        length >= 10 &&
        b.toString("hex", start + 3, start + 6) === "9d012a"
      ) {
        width = b.readUInt16LE(start + 6) & 16383;
        height = b.readUInt16LE(start + 8) & 16383;
      }
      offset = start + length + (length % 2);
    }
    if (offset !== b.length) return null;
    mime = "image/webp";
    extension = "webp";
  }
  if (
    !mime ||
    width < 1 ||
    height < 1 ||
    width > 8192 ||
    height > 8192 ||
    width * height > 16777216
  )
    return null;
  return { mime, extension, width, height };
}
