package pe.barrios.operaciones

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import pe.barrios.shared.ApiClient
import org.json.JSONObject
import org.json.JSONArray
import java.io.File
import java.util.UUID

@RunWith(AndroidJUnit4::class)
class ApiIntegrationTest {
    @Test fun sameBackendIsReachableFromAndroid() = runBlocking {
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val api=ApiClient(context,BuildConfig.PB_API_URL,BuildConfig.DEBUG)
        val health=api.request("GET","system/health").requireSuccess()
        assertEquals("ok",health.getString("status"))
        val sites=api.request("GET","public/sites").requireSuccess().getJSONArray("items")
        assertTrue(sites.length()>=2)
        val site=sites.getJSONObject(0).getString("id")
        val products=api.request("GET","public/catalog?siteId=$site&pageSize=5").requireSuccess().getJSONArray("items")
        assertTrue(products.length()>0)
        assertFalse(products.getJSONObject(0).has("cost"))
    }
    @Test fun authenticatedOrderPaymentAndPdfUseTheSameBackend() = runBlocking {
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val fixture=File(context.filesDir,"integration-account.json")
        assertTrue("Falta fixture privada inyectada por el ejecutor local",fixture.exists())
        val account=JSONObject(fixture.readText());fixture.delete()
        val api=ApiClient(context,BuildConfig.PB_API_URL,BuildConfig.DEBUG)
        try {
            val session=api.request("POST","auth/native/login",JSONObject().put("identifier",account.getString("email")).put("password",account.getString("password")).toString()).requireSuccess()
            assertFalse("El bearer nunca vuelve a JavaScript",session.has("sessionToken"))
            assertTrue(api.vault.get("session")!=null)
            val prefs=File(context.applicationInfo.dataDir,"shared_prefs/pb.secure.xml")
            assertTrue(prefs.exists())
            assertFalse("La sesión no se guarda en texto claro",prefs.readText().contains(api.vault.get("session")!!))
            val sites=api.request("GET","public/sites").requireSuccess().rows()
            val site=sites.first{it.getString("code")=="CENTRO"}.getString("id")
            val selected=api.request("POST","contexts",JSONObject().put("experience","TRABAJO").put("siteId",site).toString()).requireSuccess().getString("id")
            val clients=api.request("GET","clients",contextId=selected).requireSuccess().rows()
            val client=clients.first{it.optBoolean("active")}
            val products=api.request("GET","products?siteId=$site&pageSize=100",contextId=selected).requireSuccess().rows()
            val product=products.first{it.getString("code")=="PAN-FRA"}
            val body=JSONObject().put("siteId",site).put("clientId",client.getString("id")).put("purpose","ORDER").put("mode","INMEDIATO").put("delivery","RECOJO")
                .put("contact",JSONObject().put("name","Prueba Android ficticia").put("phone","900000000"))
                .put("receipt",JSONObject().put("type","BOLETA").put("document","12345678"))
                .put("items",JSONArray().put(JSONObject().put("productId",product.getString("id")).put("quantity","1")))
            assertEquals("La compra mínima también se valida desde Android",422,api.request("POST","quotes",body.toString(),selected).status)
            body.getJSONArray("items").getJSONObject(0).put("quantity",product.getString("minimumQuantity"))
            val quote=api.request("POST","quotes",body.toString(),selected).requireSuccess()
            val key=UUID.randomUUID().toString()
            val confirmation=JSONObject().put("quoteId",quote.getString("id")).put("acceptedDigest",quote.getString("digest")).toString()
            val order=api.request("POST","orders",confirmation,selected,key).requireSuccess()
            assertEquals("CONFIRMADO",order.getString("state"))
            val repeated=api.request("POST","orders",confirmation,selected,key).requireSuccess()
            assertEquals(order.getString("id"),repeated.getString("id"))
            val id=order.getString("id")
            for(action in listOf("PREPARE","READY")) {
                val current=api.request("GET","orders/$id",contextId=selected).requireSuccess()
                api.request("POST","orders/$id/commands",JSONObject().put("action",action).put("expectedVersion",current.getInt("operationalVersion")).put("reason","Prueba Android integrada").toString(),selected,UUID.randomUUID().toString()).requireSuccess()
            }
            val current=api.request("GET","orders/$id",contextId=selected).requireSuccess()
            val sale=api.request("POST","sales",JSONObject().put("orderId",id).put("expectedVersion",current.getInt("operationalVersion")).put("payment",JSONObject().put("method","EFECTIVO").put("received",quote.getJSONObject("snapshot").getString("total"))).toString(),selected,UUID.randomUUID().toString()).requireSuccess()
            assertEquals("ENTREGADO",api.request("GET","orders/$id",contextId=selected).requireSuccess().getString("state"))
            val pdf=api.pdf(sale.getString("id"),selected)
            assertTrue(pdf.size>500)
            assertEquals("%PDF-",String(pdf.copyOfRange(0,5)))
            api.request("POST","auth/logout","{}",selected).requireSuccess()
            assertNull(api.vault.get("session"))
        } finally { fixture.delete();api.vault.clear() }
    }
}
