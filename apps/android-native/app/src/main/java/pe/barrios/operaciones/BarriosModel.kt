package pe.barrios.operaciones

import android.app.Activity
import android.app.Application
import androidx.compose.runtime.*
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import pe.barrios.shared.*
import java.math.BigDecimal
import java.util.UUID

fun JSONObject.rows(name:String="items"):List<JSONObject> {val array=optJSONArray(name)?:return emptyList();return (0 until array.length()).map {array.getJSONObject(it)}}
enum class Screen { LOGIN, EXPERIENCE, HOME, ORDERS, ORDER, PRODUCTS, CLIENTS, NEW_ORDER, QUOTE, RECOVER, PROFILE, UNCERTAIN }
data class SelectedProduct(val id:String,val name:String,val quantity:String)

class BarriosModel(application:Application):AndroidViewModel(application) {
    val api=ApiClient(application,BuildConfig.PB_API_URL,BuildConfig.DEBUG)
    var screen by mutableStateOf(Screen.LOGIN)
    var session by mutableStateOf<JSONObject?>(null)
    var contextId by mutableStateOf<String?>(null)
    var siteId by mutableStateOf<String?>(null)
    var sites by mutableStateOf(emptyList<JSONObject>())
    var orders by mutableStateOf(emptyList<JSONObject>())
    var order by mutableStateOf<JSONObject?>(null)
    var products by mutableStateOf(emptyList<JSONObject>())
    var clients by mutableStateOf(emptyList<JSONObject>())
    var addresses by mutableStateOf(emptyList<JSONObject>())
    var selected by mutableStateOf(emptyList<SelectedProduct>())
    var quote by mutableStateOf<JSONObject?>(null)
    var busy by mutableStateOf(false)
    var error by mutableStateOf<String?>(null)
    var notice by mutableStateOf<String?>(null)
    var lookup by mutableStateOf<JSONObject?>(null)
    var verifiedEmail by mutableStateOf<String?>(null)
    var orderDraft=JSONObject()
    private var quoteSelection:String?=null
    private var orderPage=1
    var hasMore by mutableStateOf(false)

    init { run {sites=api.request("GET","public/sites").requireSuccess().rows();if(api.vault.get("session")!=null){session=api.request("GET","auth/session").requireSuccess();contextId=api.vault.get("context");siteId=api.vault.get("site");screen=if(contextId!=null)Screen.HOME else Screen.EXPERIENCE;if(api.vault.get("pending.key")!=null)screen=Screen.UNCERTAIN}} }
    private fun run(block:suspend ()->Unit){if(busy)return;viewModelScope.launch {busy=true;error=null;try{block()}catch(e:ApiFailure){error=e.message;if(e.status==401){session=null;contextId=null;screen=Screen.LOGIN}}catch(_:Exception){error="Sin conexión o resultado no comprobado. Conservamos la operación; no se confirma nada sin servidor."}finally{busy=false}}}
    fun permits(permission:String)=session?.optString("role")=="ADMINISTRADOR"||session?.optJSONObject("user")?.optJSONArray("permissions")?.let {a->(0 until a.length()).any {a.optString(it)==permission}}==true
    fun admin()=session?.optString("role")=="ADMINISTRADOR"
    fun login(email:String,password:String)=run {session=api.request("POST","auth/native/login",JSONObject().put("identifier",email).put("password",password).toString()).requireSuccess();contextId=null;siteId=null;screen=Screen.EXPERIENCE;notice=null}
    fun chooseSite(id:String)=run {val context=api.request("POST","contexts",JSONObject().put("experience","TRABAJO").put("siteId",id).toString()).requireSuccess();contextId=context.getString("id");siteId=id;api.vault.put("context",contextId!!);api.vault.put("site",id);screen=if(api.vault.get("pending.key")!=null)Screen.UNCERTAIN else Screen.HOME}
    fun logout()=run {if(api.vault.get("pending.key")!=null){screen=Screen.UNCERTAIN;return@run};api.request("POST","auth/logout","{}",contextId).requireSuccess();api.vault.clear();session=null;contextId=null;siteId=null;selected=emptyList();orders=emptyList();order=null;clients=emptyList();products=emptyList();screen=Screen.LOGIN}
    fun loadOrders(next:Int=1)=run {orderPage=next;val value=api.request("GET","orders?page=$next",contextId=contextId).requireSuccess();orders=value.rows();hasMore=value.optJSONObject("page")?.optBoolean("hasMore")?:false;screen=Screen.ORDERS}
    fun nextOrders(delta:Int)=loadOrders(maxOf(1,orderPage+delta))
    fun loadOrder(id:String)=run {order=api.request("GET","orders/$id",contextId=contextId).requireSuccess();screen=Screen.ORDER}
    fun loadProducts()=run {products=api.request("GET","products?siteId=$siteId&pageSize=100",contextId=contextId).requireSuccess().rows();screen=Screen.PRODUCTS}
    fun loadClients()=run {clients=api.request("GET","clients",contextId=contextId).requireSuccess().rows();screen=Screen.CLIENTS}
    fun beginOrder()=run {products=api.request("GET","products?siteId=$siteId&pageSize=100",contextId=contextId).requireSuccess().rows();clients=api.request("GET","clients",contextId=contextId).requireSuccess().rows();quote=null;screen=Screen.NEW_ORDER}
    fun loadAddresses(clientId:String)=run {addresses=api.request("GET","clients/$clientId/addresses",contextId=contextId).requireSuccess().rows()}
    fun addProduct(product:JSONObject,amount:String){try{val value=BigDecimal(amount);require(value>BigDecimal.ZERO);val old=selected.find {it.id==product.getString("id")};selected=selected.filter {it.id!=product.getString("id")}+SelectedProduct(product.getString("id"),product.getString("name"),(value+(old?.quantity?.toBigDecimal()?:BigDecimal.ZERO)).toPlainString());error=null}catch(_:Exception){error="Introduce una cantidad positiva válida."}}
    fun removeProduct(id:String){selected=selected.filter {it.id!=id}}
    fun getQuote(clientId:String,name:String,phone:String,mode:String,delivery:String,date:String,time:String,addressId:String,type:String,document:String)=run {
        val body=JSONObject().put("siteId",siteId).put("clientId",clientId).put("purpose","ORDER").put("mode",mode).put("delivery",delivery)
            .put("contact",JSONObject().put("name",name).put("phone",phone)).put("receipt",JSONObject().put("type",type).put("document",document))
            .put("items",JSONArray(selected.map {JSONObject().put("productId",it.id).put("quantity",it.quantity)}))
        if(mode=="FUTURO")body.put("date",date).put("time",time)
        if(delivery=="DELIVERY")body.put("addressId",addressId)
        quoteSelection=body.toString();quote=api.request("POST","quotes",body.toString(),contextId).requireSuccess();screen=Screen.QUOTE
    }
    private suspend fun critical(path:String,body:JSONObject,onSuccess:suspend (JSONObject)->Unit){
        require(api.vault.get("pending.key")==null){"Comprueba la operación anterior antes de iniciar otra."}
        val key=UUID.randomUUID().toString();api.vault.put("pending.key",key);api.vault.put("pending.path",path);api.vault.put("pending.body",body.toString());api.vault.put("pending.actor",session!!.getString("userId"));
        val value:JSONObject
        try {val result=api.request("POST",path,body.toString(),contextId,key);value=result.requireSuccess()}
        catch(e:ApiFailure){if(e.status in 400..499&&e.code!="RECONCILIATION_REQUIRED"){clearPending();throw e};screen=Screen.UNCERTAIN;throw e}
        catch(e:Exception){screen=Screen.UNCERTAIN;throw e}
        // A failed refresh after an acknowledged commit must not turn it into an uncertain write.
        clearPending();notice="Operación registrada. Puedes actualizar el detalle si falla la conexión.";onSuccess(value)
    }
    private fun clearPending(){listOf("pending.key","pending.path","pending.body","pending.actor").forEach(api.vault::remove);lookup=null}
    fun confirm()=run {val q=requireNotNull(quote);try{critical("orders",JSONObject().put("quoteId",q.getString("id")).put("acceptedDigest",q.getString("digest"))){result->selected=emptyList();quote=null;orderDraft=JSONObject();quoteSelection=null;order=api.request("GET","orders/"+result.getString("id"),contextId=contextId).requireSuccess();screen=Screen.ORDER;notice="Pedido confirmado automáticamente."}}catch(e:ApiFailure){if(e.code!="QUOTE_CHANGED")throw e;quote=api.request("POST","quotes",requireNotNull(quoteSelection),contextId).requireSuccess();screen=Screen.QUOTE;notice="Las condiciones cambiaron. Revisa el nuevo total y confirma únicamente si lo aceptas."}}
    fun transition(action:String,reason:String)=run {val value=requireNotNull(order);val id=value.getString("id");critical("orders/$id/commands",JSONObject().put("action",action).put("expectedVersion",value.getInt("operationalVersion")).put("reason",reason)){order=api.request("GET","orders/$id",contextId=contextId).requireSuccess();screen=Screen.ORDER}}
    fun pay(received:String)=run {val value=requireNotNull(order);val id=value.getString("id");critical("sales",JSONObject().put("orderId",id).put("expectedVersion",value.getInt("operationalVersion")).put("payment",JSONObject().put("method","EFECTIVO").put("received",received))){order=api.request("GET","orders/$id",contextId=contextId).requireSuccess();screen=Screen.ORDER;notice="Entrega y cobro registrados conjuntamente."}}
    fun createClient(firstName:String,lastName:String,email:String,phone:String)=run {critical("clients",JSONObject().put("firstName",firstName).put("lastName",lastName).put("email",if(email.isBlank())JSONObject.NULL else email).put("phone",phone).put("active",true).put("notes","")){clients=api.request("GET","clients",contextId=contextId).requireSuccess().rows();screen=Screen.CLIENTS;notice="Contacto comercial creado sin cuenta de acceso."}}
    fun checkOperation()=run {val owner=api.vault.get("pending.actor");if(owner!=session?.optString("userId"))throw IllegalStateException("Inicia sesión con el titular de la operación.");val key=requireNotNull(api.vault.get("pending.key"));lookup=api.request("GET","operations/$key",contextId=contextId).requireSuccess();screen=Screen.UNCERTAIN}
    fun reconcileOperation()=run {val key=requireNotNull(api.vault.get("pending.key"));require(api.vault.get("pending.actor")==session?.optString("userId"));lookup=api.request("POST","operations/$key/reconcile","{}",contextId).requireSuccess();screen=Screen.UNCERTAIN}
    fun acknowledgeOperation()=run {if(lookup?.optString("status")=="REGISTRADO"||lookup?.optBoolean("rejected")==true){clearPending();screen=Screen.HOME;notice="Resultado comprobado. Revisa el historial antes de realizar una operación nueva."}}
    fun printReceipt(activity:Activity)=run {val sale=order?.optJSONObject("sale")?:return@run;val bytes=api.pdf(sale.getString("id"),contextId);NativeDocuments.print(activity,bytes)}
    fun verifyGoogle(activity:Activity,purpose:String,password:String?=null)=run {val result=GoogleIdentity.verify(activity,api,purpose,password,contextId);verifiedEmail=result.getString("email");if(purpose=="LINK"){api.request("POST","auth/google/link","{}",contextId).requireSuccess();session=api.request("GET","auth/session",contextId=contextId).requireSuccess();notice="Google vinculado."}}
    fun recover(password:String,confirmation:String)=run {api.request("POST","auth/recover",JSONObject().put("password",password).put("confirmation",confirmation).toString()).requireSuccess();verifiedEmail=null;screen=Screen.LOGIN;notice="Contraseña actualizada. Inicia sesión."}
    fun back(){if(api.vault.get("pending.key")!=null){screen=Screen.UNCERTAIN;return};screen=when(screen){Screen.ORDER->Screen.ORDERS;Screen.QUOTE->Screen.NEW_ORDER;Screen.LOGIN,Screen.EXPERIENCE,Screen.RECOVER->Screen.LOGIN;else->Screen.HOME};error=null}
}
