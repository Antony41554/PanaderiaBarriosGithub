package pe.barrios.panaderia

import com.getcapacitor.*
import com.getcapacitor.annotation.CapacitorPlugin
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import pe.barrios.shared.ApiClient
import pe.barrios.shared.GoogleIdentity
import pe.barrios.shared.NativeDocuments

@CapacitorPlugin(name="BarriosSession")
class BarriosSessionPlugin: Plugin() {
    private lateinit var api: ApiClient
    override fun load(){api=ApiClient(context,BuildConfig.PB_API_URL,BuildConfig.DEBUG)}
    @PluginMethod fun request(call: PluginCall){
        val path=call.getString("path")?:return call.reject("Ruta requerida.")
        val actual=if(path=="auth/web/login")"auth/native/login" else path
        activity.lifecycleScope.launch {
            try{val result=api.request(call.getString("method")?:"GET",actual,call.getString("body")?:"{}",call.getString("contextId"),call.getString("key"));call.resolve(JSObject().put("status",result.status).put("body",result.body).put("serverUrl",BuildConfig.PB_API_URL))}
            catch (error: Exception){
                if(BuildConfig.DEBUG)android.util.Log.w("BarriosTransport",error.javaClass.simpleName+"/"+(error.cause?.javaClass?.simpleName?:"none"))
                call.reject("No se pudo comprobar el resultado. Conserva la clave original antes de reintentar.","NETWORK_ERROR")
            }
        }
    }
    @PluginMethod fun googleProof(call:PluginCall){
        val purpose=call.getString("purpose")?:return call.reject("Finalidad requerida.")
        activity.lifecycleScope.launch {try{val result=GoogleIdentity.verify(activity,api,purpose,call.getString("currentPassword"),call.getString("contextId"));call.resolve(JSObject(result.toString()))}catch (_:Exception){call.reject("Google no pudo verificar la identidad. Comprueba cuenta, cliente Android y firma.","GOOGLE_UNAVAILABLE")}}
    }
    @PluginMethod fun openReceipt(call:PluginCall){
        val id=call.getString("id")?:return call.reject("Documento requerido.")
        activity.lifecycleScope.launch {try{val bytes=api.pdf(id,call.getString("contextId"));NativeDocuments.print(activity,bytes);call.resolve()}catch (_:Exception){call.reject("No se pudo descargar el comprobante informativo.","DOCUMENT_UNAVAILABLE")}}
    }
    @PluginMethod fun uploadImage(call:PluginCall){
        val value=call.getString("base64")?:return call.reject("Imagen requerida.")
        if(value.length>7*1024*1024)return call.reject("Imagen demasiado grande.")
        activity.lifecycleScope.launch {try{val result=api.uploadImage(android.util.Base64.decode(value,android.util.Base64.DEFAULT),call.getString("mime")?:"",call.getString("contextId"));call.resolve(JSObject().put("status",result.status).put("body",result.body))}catch(_:Exception){call.reject("No se pudo cargar la imagen.","UPLOAD_UNAVAILABLE")}}
    }
}
