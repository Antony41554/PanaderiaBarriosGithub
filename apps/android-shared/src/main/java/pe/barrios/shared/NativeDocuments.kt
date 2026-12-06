package pe.barrios.shared

import android.app.Activity
import android.content.Context
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.*
import java.io.FileOutputStream

object NativeDocuments {
    fun print(activity: Activity, bytes: ByteArray) {
        val manager=activity.getSystemService(Context.PRINT_SERVICE) as PrintManager
        manager.print("Comprobante informativo Barrios",object: PrintDocumentAdapter(){
            override fun onLayout(old: PrintAttributes?, new: PrintAttributes?, signal: CancellationSignal?, callback: LayoutResultCallback, extras: Bundle?) {
                if(signal?.isCanceled==true) { callback.onLayoutCancelled();return }
                callback.onLayoutFinished(PrintDocumentInfo.Builder("comprobante-informativo.pdf").setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(),true)
            }
            override fun onWrite(pages: Array<out PageRange>?, destination: ParcelFileDescriptor, signal: CancellationSignal?, callback: WriteResultCallback) {
                if(signal?.isCanceled==true) {callback.onWriteCancelled();return}
                try {FileOutputStream(destination.fileDescriptor).use {it.write(bytes)};callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))}
                catch (_: Exception){callback.onWriteFailed("No se pudo guardar el documento.")}
            }
        },null)
    }
}
