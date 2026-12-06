"""VPL-01: valida documentación y el contrato inicial; no ejecuta la aplicación.

Uso: python scripts/validar_documentacion.py --require-originals
      python scripts/validar_documentacion.py --report docs/plan/validacion_documental.json
No instala dependencias, accede a servicios ni escribe sin --report.
jsonschema, si está disponible, añade validación de ejemplos; no se instala.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import importlib.util
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
CONTEXT = ROOT / "contexto"
MATERIALS = ROOT.parent
ERRORS: list[str] = []
COUNTS: dict[str, int] = {}


def check(condition: bool, message: str) -> None:
    if not condition:
        ERRORS.append(message)


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8-sig")


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def table_rows(text: str) -> list[list[str]]:
    return [[part.strip() for part in line.strip().strip("|").split("|")]
            for line in text.splitlines() if line.startswith("|")]


def section(text: str, name: str) -> str:
    match = re.search(r"^### " + re.escape(name) + r"\s*$([\s\S]*?)(?=^### |^## |\Z)",
                      text, re.M)
    check(match is not None, "SECTION:" + name)
    return match.group(1) if match else ""


def heading_slugs(text: str) -> set[str]:
    result: set[str] = set()
    seen: dict[str, int] = {}
    for heading in re.findall(r"^#{1,6} (.+)$", text, re.M):
        heading = re.sub(r"\[([^]]+)\]\([^)]+\)", r"\1", heading)
        slug = re.sub(r"[^\w\- ]", "", html.unescape(heading).lower()).replace(" ", "-")
        count = seen.get(slug, 0)
        seen[slug] = count + 1
        result.add(slug if count == 0 else slug + "-" + str(count))
    return result


def validate_links(files: list[Path]) -> None:
    count = 0
    for file in files:
        text = read(file)
        check(len(re.findall(r"^\s*```", text, re.M)) % 2 == 0, "FENCE:" + file.name)
        table_width = None
        in_fence = False
        for number, line in enumerate(text.splitlines(), 1):
            if line.lstrip().startswith("```"):
                in_fence = not in_fence
            if not in_fence and line.startswith("|"):
                width = len(line.strip().strip("|").split("|"))
                if table_width is not None:
                    check(width == table_width, f"TABLE:{file.name}:{number}")
                table_width = width
            else:
                table_width = None
        for target in re.findall(r"\]\(([^)]+)\)", text):
            if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", target):
                continue
            path, _, anchor = unquote(target.strip("<>")).partition("#")
            dest = (file.parent / path).resolve() if path else file
            check(dest.exists(), "LINK:" + file.name + ":" + target)
            if anchor and dest.is_file() and dest.suffix == ".md":
                check(anchor in heading_slugs(read(dest)),
                      "ANCHOR:" + file.name + ":" + target)
            count += 1
    COUNTS["links"] = count


def ids(prefix: str, count: int) -> set[str]:
    return {f"{prefix}-{number:02d}" for number in range(1, count + 1)}


def validate_inventory(files: list[Path]) -> None:
    cat = read(CONTEXT / "20_catalogo_interfaces.md")
    nodes = re.findall(r"^### ([A-Z]{3}-\d{2})\s*$", cat, re.M)
    check(len(nodes) == len(set(nodes)) == 82, "NODES:count/duplicates")
    check("MOD-01" not in nodes, "NODES:removed MOD-01 active")
    definitions = {
        "CTX-RF": ("02_requisitos_funcionales.md", 40),
        "CTX-RNF": ("03_requisitos_no_funcionales.md", 15),
        "ESC": ("18_pruebas_criterios_aceptacion.md", 45),
        "TST": ("18_pruebas_criterios_aceptacion.md", 16),
    }
    for prefix, (filename, count) in definitions.items():
        found = re.findall(r"^\| (" + prefix + r"-\d{2}) \|", read(CONTEXT / filename), re.M)
        check(len(found) == count and set(found) == ids(prefix, count), "INVENTORY:" + prefix)
        COUNTS[prefix] = len(found)
    rules = re.findall(r"^### (RN-\d{2})\.", read(CONTEXT / "07_reglas_negocio.md"), re.M)
    check(len(rules) == 26 and set(rules) == ids("RN", 26), "INVENTORY:RN")
    COUNTS["RN"] = len(rules)
    COUNTS["nodes"] = len(nodes)
    owner = read(CONTEXT / "21_decisiones_restricciones_pendientes.md")
    for prefix in ("PEN", "DEC"):
        defined = set(re.findall(r"^\| (" + prefix + r"-\d{2}) \|", owner, re.M))
        for file in files:
            for ident in set(re.findall(r"\b" + prefix + r"-\d{2}\b", read(file))):
                check(ident in defined, "UNDEFINED:" + file.name + ":" + ident)
    known = set(nodes) | {"MOD-01"}
    for file in files:
        for node in set(re.findall(r"\b(?:PUB|AUT|CLI|ADM|CAT|SED|INV|PRO|GCL|PED|VEN|REP|MOD|SIS|DEM)-\d{2}\b", read(file))):
            check(node in known, "UNKNOWN_NODE:" + file.name + ":" + node)


def validate_plan() -> dict[str, list[str]]:
    text = read(CONTEXT / "27_plan_implementacion.md")
    matches = list(re.finditer(r"^### (PB-\d{2})\. (.+)$", text, re.M))
    task_ids = [m.group(1) for m in matches]
    check(len(task_ids) == 25 and set(task_ids) == ids("PB", 25), "PLAN:task inventory")
    deps: dict[str, list[str]] = {}
    fields = ["Hito", "Objetivo y resultado", "Alcance", "Dependencias",
              "Decisiones/configuración previas", "Requisitos, reglas y nodos",
              "Aceptación, pruebas y evidencia", "Condición de terminado y riesgos"]
    for i, match in enumerate(matches):
        block = text[match.end():matches[i + 1].start() if i + 1 < len(matches) else text.index("## E.")]
        for field in fields:
            check("**" + field + ":**" in block, "PLAN:field:" + match.group(1) + ":" + field)
        line = re.search(r"\*\*Dependencias:\*\* ([^\n]+)", block)
        deps[match.group(1)] = re.findall(r"PB-\d{2}", line.group(1)) if line else []
    visited: set[str] = set()
    visiting: set[str] = set()
    def visit(task: str) -> None:
        if task in visiting:
            ERRORS.append("PLAN:cycle:" + task)
            return
        if task in visited:
            return
        visiting.add(task)
        for dep in deps.get(task, []):
            check(dep in deps, "PLAN:unknown dependency:" + dep)
            visit(dep)
        visiting.remove(task)
        visited.add(task)
    for task in deps:
        visit(task)
    for task in set(re.findall(r"\bPB-\d{2}\b", text)):
        check(task in deps, "PLAN:unknown reference:" + task)
    matrix_specs = [
        ("E1. Requisitos funcionales", ids("CTX-RF", 40), "CTX-RF"),
        ("E2. Reglas y submodelos", ids("RN", 26), "RN"),
        ("E3. Referencias del grafo", set(re.findall(r"^### ([A-Z]{3}-\d{2})\s*$",
             read(CONTEXT / "20_catalogo_interfaces.md"), re.M)), "NODE"),
        ("E4. Requisitos no funcionales", ids("CTX-RNF", 15), "CTX-RNF"),
        ("E5. Escenarios", ids("ESC", 45), "ESC"),
        ("E6. Pruebas adicionales", ids("TST", 16), "TST"),
    ]
    known_tests = ids("ESC", 45) | ids("TST", 16) | {"VPL-01", "CAL-01", "CAL-02", "CAL-03", "OPS-01", "DOC-01"}
    for name, expected, label in matrix_specs:
        rows = [r for r in table_rows(section(text, name)) if r and r[0] in expected]
        found = [r[0] for r in rows]
        check(len(found) == len(expected) and set(found) == expected, "PLAN:coverage:" + label)
        for row in rows:
            check(len(row) >= 3, "PLAN:columns:" + row[0])
            assigned = re.findall(r"PB-\d{2}", row[1])
            check(bool(assigned) and all(t in deps for t in assigned), "PLAN:task mapping:" + row[0])
            check(bool(re.search(r"\bH[0-7]\b", row[-1])), "PLAN:milestone:" + row[0])
            if name not in ("E5. Escenarios", "E6. Pruebas adicionales"):
                tests = re.findall(r"(?:ESC|TST|VPL|CAL|OPS|DOC)-\d{2}", row[2])
                check(bool(tests) and set(tests) <= known_tests, "PLAN:test mapping:" + row[0])
        COUNTS["plan_" + label] = len(found)
    submodels = section(text, "E2. Reglas y submodelos")
    check(set(re.findall(r"PROM-[1-7]\b", submodels)) == {f"PROM-{n}" for n in range(1, 8)}, "PLAN:promotions")
    check({f"7.{n}" for n in range(1, 10)} <= set(re.findall(r"7\.[1-9]\b", submodels)), "PLAN:production")
    COUNTS["tasks"] = len(task_ids)
    return deps


def resolve_ref(document: dict, pointer: str):
    check(pointer.startswith("#/"), "OPENAPI:nonlocal ref")
    value = document
    try:
        for part in pointer[2:].split("/"):
            value = value[part.replace("~1", "/").replace("~0", "~")]
        return value
    except (KeyError, TypeError):
        ERRORS.append("OPENAPI:missing ref:" + pointer)
        return {}


def walk(value):
    yield value
    if isinstance(value, dict):
        for child in value.values():
            yield from walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk(child)


def validate_openapi() -> str:
    path = ROOT / "docs/api/openapi.v1.json"
    document = json.loads(read(path))
    check(document["openapi"] == "3.1.0", "OPENAPI:version")
    operation_ids: list[str] = []
    for value in walk(document):
        if isinstance(value, dict) and "$ref" in value:
            resolve_ref(document, value["$ref"])
    for route, path_item in document["paths"].items():
        for method, op in path_item.items():
            if method not in {"get", "post", "put", "patch", "delete"}:
                continue
            operation_ids.append(op["operationId"])
            check(op.get("x-implementation-status") in {"NO_INICIADO", "PARCIAL", "VERIFICADO"},
                  "OPENAPI:implementation status")
            check(bool(re.fullmatch(r"PB-\d{2}", op.get("x-plan-task", ""))), "OPENAPI:task")
            params = [resolve_ref(document, p["$ref"]) if "$ref" in p else p for p in op.get("parameters", [])]
            names = {(p["in"], p["name"]) for p in params}
            for placeholder in re.findall(r"\{([^}]+)\}", route):
                check(("path", placeholder) in names, "OPENAPI:path parameter:" + route)
            check(any(str(status).startswith("2") for status in op["responses"]), "OPENAPI:success response")
            check("default" in op["responses"] or "503" in op["responses"], "OPENAPI:unavailable response")
            critical = method == "post" and any(x in route for x in ("/orders", "/sales", "/inventory/"))
            if critical:
                check(("header", "Idempotency-Key") in names, "OPENAPI:idempotency:" + route)
                check(("header", "X-CSRF-Token") in names, "OPENAPI:csrf:" + route)
            if method == "get":
                check("requestBody" not in op, "OPENAPI:get body:" + route)
    check(len(operation_ids) == len(set(operation_ids)), "OPENAPI:duplicate operationId")
    COUNTS["openapi_operations"] = len(operation_ids)
    COUNTS["openapi_schemas"] = len(document["components"]["schemas"])
    if not importlib.util.find_spec("jsonschema"):
        return "not_available; local references/paths checked, schema examples not executed"
    from jsonschema import Draft202012Validator, FormatChecker
    for name, schema in document["components"]["schemas"].items():
        try:
            Draft202012Validator.check_schema(schema)
        except Exception as exc:
            ERRORS.append("SCHEMA:" + name + ":" + type(exc).__name__)
    def valid(name, instance, expected):
        schema = {"$ref": "#/components/schemas/" + name, "components": document["components"]}
        validator = Draft202012Validator(schema, format_checker=FormatChecker())
        result = validator.is_valid(instance)
        check(result == expected, "SCHEMA_EXAMPLE:" + name + ":" + ("valid" if expected else "invalid"))
    u = "11111111-1111-4111-8111-111111111111"
    examples = [
        ("Money", "1.00", True), ("Money", 1.0, False), ("Money", "1.001", False),
        ("Money", "1e3", False), ("Quantity", "1.500", True), ("Quantity", 2, False),
        ("Quantity", "1.0001", False), ("Quantity", "-1", False),
        ("ReceiptRequest", {"type": "BOLETA", "document": "00000000"}, True),
        ("ReceiptRequest", {"type": "FACTURA", "document": "20100070970"}, True),
        ("ReceiptRequest", {"type": "BOLETA", "document": "short"}, False),
        ("ReceiptRequest", {"type": "BOLETA", "document": "00000000", "name": "extra"}, False),
        ("PaymentRequest", {"method": "EFECTIVO", "received": "10.00"}, True),
        ("PaymentRequest", {"method": "EXTERNO", "reference": "fixture", "verified": True}, True),
        ("PaymentRequest", {"method": "EXTERNO", "reference": "fixture", "verified": False}, False),
        ("VersionCommand", {"expectedVersion": 1}, True),
        ("VersionCommand", {"expectedVersion": 0}, False),
        ("VersionCommand", {"expectedVersion": 1, "state": "ENTREGADO"}, False),
        ("QuoteRequest", {"siteId": u, "purpose": "ORDER", "mode": "INMEDIATO", "delivery": "RECOJO",
                          "items": [{"productId": u, "quantity": "1"}], "contact": {"name":"Fixture","phone":"900000000"}, "receipt":{"type":"BOLETA","document":"00000000"}}, True),
        ("QuoteRequest", {"siteId": u, "purpose": "ORDER", "mode": "FUTURO", "delivery": "RECOJO",
                          "items": [{"productId": u, "quantity": "1"}], "contact": {"name":"Fixture","phone":"900000000"}, "receipt":{"type":"BOLETA","document":"00000000"}}, False),
        ("ApiError", {"code": "STOCK_CHANGED", "message": "fixture", "correlationId": u}, True),
        ("ApiError", {"code": "UNKNOWN", "message": "fixture", "correlationId": u}, True),
    ]
    for name, instance, expected in examples:
        valid(name, instance, expected)
    COUNTS["schema_examples"] = len(examples)
    return "draft2020-12 schema syntax and examples checked; not full OAS conformance or API execution"


def validate_sources(required: bool) -> dict:
    source_doc = read(CONTEXT / "22_fuentes_precedencia.md")
    results = {}
    for cols in table_rows(source_doc):
        if len(cols) == 4 and cols[0].startswith("SRC-") and re.fullmatch(r"[a-f0-9]{64}", cols[-1]):
            file = MATERIALS / cols[1]
            if file.exists():
                same = digest(file) == cols[-1]
                results[cols[0]] = "unchanged" if same else "changed"
                check(same, "SOURCE_CHANGED:" + cols[0])
            else:
                results[cols[0]] = "not_local"
                check(not required, "SOURCE_MISSING:" + cols[0])
    for name in ("package.json", "package-lock.json", "neon.ts", ".gitignore"):
        match = re.search(r"\| " + re.escape(name) + r" \| ([a-f0-9]{64}) \|", source_doc)
        if match:
            results[name] = "unchanged" if digest(ROOT / name) == match.group(1) else "changed_since_initial"
    graph = MATERIALS / "Grafo_Integral_Panaderia_Barrios_v2.1.md"
    sql = MATERIALS / "PanaderiaBarriosDB_v2_1.sql"
    if graph.exists():
        source_nodes = set(re.findall(r"^### ([A-Z]{3}-\d{2}) —", read(graph), re.M))
        cat_nodes = set(re.findall(r"^### ([A-Z]{3}-\d{2})\s*$", read(CONTEXT / "20_catalogo_interfaces.md"), re.M))
        check(source_nodes == cat_nodes, "SOURCE_NODES_DIFFER")
    if sql.exists():
        text = read(sql)
        tables = set(re.findall(r"^CREATE TABLE (\w+)", text, re.M))
        views = set(re.findall(r"^CREATE VIEW (\w+)", text, re.M))
        audit = read(CONTEXT / "13_base_datos_integridad.md").split("## Auditoría de adaptación por objeto")[1]
        objects = {row[0] for row in table_rows(audit)}
        check(tables <= objects and len(tables) == 61, "SQL_AUDIT:tables")
        check(views <= objects and len(views) == 19, "SQL_AUDIT:views")
        COUNTS["sql_tables_audited"] = len(tables)
        COUNTS["sql_views_audited"] = len(views)
    return results


def validate_secrets(files: list[Path]) -> None:
    values = []
    for env in ROOT.glob(".env*"):
        for line in read(env).splitlines():
            if "=" not in line or line.lstrip().startswith("#"):
                continue
            key, value = line.split("=", 1)
            value = value.strip().strip(chr(34)).strip(chr(39))
            if re.search(r"SECRET|TOKEN|PASSWORD|DATABASE_URL|ACCESS_KEY", key) and len(value) > 8:
                values.append(value)
    private_accounts = ROOT / ".development" / "accesos.json"
    if private_accounts.exists():
        accounts = json.loads(read(private_accounts))
        values.extend(a["password"] for a in accounts if isinstance(a.get("password"), str))
    for file in files:
        text = read(file)
        check(not any(v in text for v in values), "SECRET_VALUE:" + file.relative_to(ROOT).as_posix())
        check(not re.search(r"postgres(?:ql)?://\S+|GOCSPX-[A-Za-z0-9_-]+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----", text),
              "SECRET_PATTERN:" + file.relative_to(ROOT).as_posix())
    COUNTS["sensitive_values_compared_without_output"] = len(values)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--require-originals", action="store_true")
    parser.add_argument("--report", help="Salida JSON dentro del proyecto; sin valores sensibles.")
    args = parser.parse_args()
    files = sorted(CONTEXT.glob("*.md"))
    readme = read(CONTEXT / "README.md")
    for file in files:
        if file.name != "README.md":
            check(f"]({file.name})" in readme, "INDEX:" + file.name)
    extra_markdown = [ROOT / "AGENTS.md", ROOT / "README.md"]
    extra_markdown += list((ROOT / "docs").rglob("*.md"))
    validate_links(files + [file for file in extra_markdown if file.exists()])
    validate_inventory(files)
    dependencies = validate_plan()
    schema_check = validate_openapi()
    sources = validate_sources(args.require_originals)
    public_files = files + [file for file in extra_markdown if file.exists()]
    public_files += [ROOT / "docs/api/openapi.v1.json", Path(__file__),
                     ROOT / "package.json", ROOT / "package-lock.json"]
    for directory in ("apps/api/src", "apps/api/test", "apps/web/src", "apps/web/dist", "packages/contracts/src", "apps/android-shared", "apps/android-native/app/src", "apps/mobile/android/app/src", "scripts", "tests"):
        public_files += [file for file in (ROOT / directory).rglob("*")
                         if file.is_file() and file.suffix in {".ts", ".tsx", ".css", ".js", ".mjs", ".json", ".html", ".kt", ".java", ".xml", ".gradle", ".py"}
                         and "generated" not in file.parts and "build" not in file.parts]
    public_files += [ROOT / "render.yaml", ROOT / ".env.example"]
    validate_secrets(public_files)
    COUNTS["context_markdown"] = len(files)
    result = {"check": "VPL-01", "scope": "documental; sin aplicación ni servicios externos",
              "counts": COUNTS, "sources": sources, "dependencies": dependencies,
              "inputs_sha256": {file.relative_to(ROOT).as_posix(): digest(file)
                               for file in public_files},
              "schema_validation": schema_check, "errors": ERRORS,
              "status": "passed" if not ERRORS else "failed"}
    output = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.report:
        target = (ROOT / args.report).resolve()
        if not target.is_relative_to(ROOT) or target.suffix != ".json":
            parser.error("--report debe ser JSON dentro del proyecto")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(output, encoding="utf-8")
    print(output, end="")
    return int(bool(ERRORS))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
