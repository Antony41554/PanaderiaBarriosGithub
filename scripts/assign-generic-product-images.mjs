/** Explicitly authorized generic photos for the public fictional catalog. Uses existing app APIs. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";

const origin = "https://panaderiabarrios.onrender.com";
const base = origin + "/api/v1/";
const folder = ".development/product-images";
mkdirSync(folder, { recursive: true });
const journalPath = folder + "/assignment.json";
const journal = existsSync(journalPath)
  ? JSON.parse(readFileSync(journalPath, "utf8"))
  : { origin, uploads: {}, products: {}, checks: [] };
if (journal.origin !== origin) throw Error("ORIGIN_MISMATCH");
const intent = JSON.parse(readFileSync("docs/imagenes/asignacion-generica.json", "utf8"));
const persist = () => writeFileSync(journalPath, JSON.stringify(journal, null, 2));
let token = "",
  contextId = "";
async function api(path, body, method = body === undefined ? "GET" : "POST", key) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { authorization: "Bearer " + token } : {}),
      ...(contextId ? { "x-context-id": contextId } : {}),
      ...(body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...(key ? { "idempotency-key": key } : {}),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
    redirect: "error",
  });
  const data = await response.json();
  if (!response.ok)
    throw Error(path.split("?")[0] + ":HTTP_" + response.status + ":" + data.code);
  return data;
}
const fields = [
  "code",
  "name",
  "description",
  "categoryId",
  "kind",
  "unit",
  "step",
  "price",
  "cost",
  "minimum",
  "stockMinimum",
  "minimumAtSale",
  "futureEnabled",
  "temporarilyUnavailable",
  "shelfHours",
  "minutesPerUnit",
  "active",
];
function productBody(p, imageId) {
  return {
    ...Object.fromEntries(fields.map((k) => [k, p[k]])),
    imageId,
    expectedVersion: p.version,
    components: p.components.map((c) => ({ productId: c.productId, quantity: c.quantityPerUnit })),
  };
}
function preserved(before, after) {
  return (
    fields.every((k) => String(before[k]) === String(after[k])) &&
    JSON.stringify(before.components.map((c) => [c.productId, c.quantityPerUnit]).sort()) ===
      JSON.stringify(after.components.map((c) => [c.productId, c.quantityPerUnit]).sort())
  );
}
async function internalProduct(id) {
  const p = (await api("products?ids=" + id + "&pageSize=100")).items.find((p) => p.id === id);
  if (!p) throw Error("PRODUCT_NOT_FOUND");
  return p;
}
try {
  if (!(await api("public/config")).example) throw Error("EXAMPLE_REQUIRED");
  const sites = (await api("public/sites")).items;
  const publicProducts = new Map();
  for (const s of sites) {
    for (let page = 1; ; page++) {
      const data = await api("public/catalog?siteId=" + s.id + "&pageSize=100&page=" + page);
      for (const p of data.items) publicProducts.set(p.id, p);
      if (!data.page.hasMore) break;
    }
  }
  if (!publicProducts.size) throw Error("EMPTY_PUBLIC_CATALOG");
  const accounts = JSON.parse(readFileSync(".development/accesos.json", "utf8"));
  const account = accounts.find((a) => a.email === "admin@barrios.example");
  const session = await api("auth/native/login", {
    identifier: account.email,
    password: account.password,
  });
  token = session.sessionToken;
  contextId = (
    await api("contexts", {
      experience: "TRABAJO",
      siteId: sites.find((s) => s.code === "CENTRO").id,
    })
  ).id;
  for (const publicProduct of publicProducts.values()) {
    const sourceId = intent.products[publicProduct.code] ?? intent.defaultPhoto;
    const source = intent.photos.find((s) => s.photoId === sourceId);
    if (!source) throw Error("SOURCE_REQUIRED:" + publicProduct.code);
    if (!journal.uploads[sourceId]) {
      const download = await fetch(source.downloadUrl, {
        signal: AbortSignal.timeout(45000),
        redirect: "error",
      });
      if (!download.ok || !download.headers.get("content-type")?.startsWith("image/jpeg"))
        throw Error("IMAGE_DOWNLOAD_FAILED:" + sourceId);
      const bytes = Buffer.from(await download.arrayBuffer());
      if (
        bytes.length > 5 * 1024 * 1024 ||
        bytes.length < 12 ||
        bytes[0] !== 255 ||
        bytes[1] !== 216
      )
        throw Error("IMAGE_CONTENT_INVALID:" + sourceId);
      writeFileSync(folder + "/" + sourceId + ".jpg", bytes);
      const form = new FormData();
      form.append(
        "file",
        new Blob([bytes], { type: "image/jpeg" }),
        "generic-" + sourceId + ".jpg",
      );
      const asset = await api("files/images", form);
      journal.uploads[sourceId] = {
        assetId: asset.id,
        size: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
      persist();
    }
    const image = journal.uploads[sourceId];
    let current = await internalProduct(publicProduct.id);
    const previous = journal.products[current.id];
    if (!previous) {
      journal.products[current.id] = {
        before: current,
        sourceId,
        imageId: image.assetId,
        key: randomUUID(),
        state: "PREPARED",
      };
      persist();
    }
    const entry = journal.products[current.id];
    if (current.imageId !== image.assetId) {
      if (entry.state === "VERIFIED")
        throw Error("PRODUCT_CHANGED_SINCE_ASSIGNMENT:" + current.code);
      if (entry.before.version !== current.version) throw Error("VERSION_CHANGED:" + current.code);
      entry.body = productBody(current, image.assetId);
      persist();
      await api("products/" + current.id, entry.body, "PATCH", entry.key);
      current = await internalProduct(current.id);
    }
    if (current.imageId !== image.assetId || !preserved(entry.before, current))
      throw Error("NON_IMAGE_CHANGE_OR_IMAGE_MISSING:" + current.code);
    entry.state = "VERIFIED";
    entry.afterVersion = current.version;
    persist();
    console.log(JSON.stringify({ code: current.code, assigned: true, otherFieldsPreserved: true }));
  }
  journal.sites = sites.map((s) => ({ id: s.id, code: s.code }));
  journal.completedAt = new Date().toISOString();
  persist();
} finally {
  if (token) await api("auth/logout", {}).catch(() => undefined);
  const products = Object.values(journal.products).map((p) => ({
    code: p.before.code,
    name: p.before.name,
    productId: p.before.id,
    photoId: p.sourceId,
    imageId: p.imageId,
    previousImageId: p.before.imageId,
    state: p.state,
    versionBefore: p.before.version,
    versionAfter: p.afterVersion,
  }));
  writeFileSync(
    "docs/imagenes/asignacion-resultado.json",
    JSON.stringify(
      {
        date: new Date().toISOString(),
        origin,
        scope:
          "Imágenes genéricas autorizadas para todos los productos públicos visibles, incluidos fixtures; solo imageId y versión cambian. No confirma correspondencia exacta de receta, presentación o cantidades.",
        assigned: products.filter((p) => p.state === "VERIFIED").length,
        distinctUploadedImages: Object.keys(journal.uploads).length,
        completed: !!journal.completedAt,
        products,
        images: Object.entries(journal.uploads).map(([photoId, image]) => ({
          photoId: Number(photoId),
          ...image,
        })),
      },
      null,
      2,
    ) + "\n",
  );
}
