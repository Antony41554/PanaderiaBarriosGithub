import { isNative, nativeSession } from "./native";
export async function openReceipt(id: string) {
  if (isNative()) {
    await nativeSession.openReceipt({
      id,
      contextId: sessionStorage.getItem("pb_context") ?? undefined,
    });
    return;
  }
  const target = window.open("about:blank", "_blank"),
    context = sessionStorage.getItem("pb_context");
  try {
    const response = await fetch("/api/v1/sales/" + id + "/receipt.pdf", {
      credentials: "same-origin",
      headers: context ? { "x-context-id": context } : {},
    });
    if (!response.ok) throw new Error("No se pudo obtener el documento informativo.");
    const url = URL.createObjectURL(await response.blob());
    if (target) target.location.href = url;
    else {
      const link = document.createElement("a");
      link.href = url;
      link.download = "comprobante-informativo.pdf";
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    target?.close();
    throw error;
  }
}
