package pe.barrios.panaderia

import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class BridgeIntegrationTest {
    @Test fun packagedWebAndNativeSessionBridgeWorkTogether() {
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val config=JSONObject(context.assets.open("capacitor.config.json").bufferedReader().readText())
        assertEquals("none",config.getString("loggingBehavior"))
        val fixture=File(context.filesDir,"integration-account.json")
        assertTrue("Falta fixture privada del ejecutor local",fixture.exists())
        val account=JSONObject(fixture.readText());fixture.delete()
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            fun evaluate(script:String):String {
                val result=AtomicReference<String>();val latch=CountDownLatch(1)
                scenario.onActivity{activity->activity.bridge.webView.evaluateJavascript(script){value->result.set(value);latch.countDown()}}
                assertTrue("JavaScript del WebView no respondió",latch.await(20,TimeUnit.SECONDS))
                return result.get()
            }
            fun waitFor(predicate:()->Boolean) {val deadline=System.currentTimeMillis()+90000;while(System.currentTimeMillis()<deadline){if(predicate())return;Thread.sleep(500)};fail("El WebView no alcanzó el estado esperado")}
            waitFor {evaluate("Boolean(window.Capacitor && window.Capacitor.nativePromise && document.querySelector('h1'))")=="true"}
            assertTrue(evaluate("document.body.innerText.includes('Panadería Barrios')")=="true")
            val login=JSONObject().put("method","POST").put("path","auth/web/login").put("body",JSONObject().put("identifier",account.getString("email")).put("password",account.getString("password")).toString())
            // Logging is disabled before credentials ever enter the bridge. Never return them to JUnit output.
            evaluate("window.pbBridgeTest='pending';window.Capacitor.nativePromise('BarriosSession','request',${login}).then(r=>{const b=JSON.parse(r.body);window.pbBridgeTest=(r.status===201&&!b.sessionToken&&b.userId)?'authenticated':'failed'}).catch(()=>window.pbBridgeTest='failed');true")
            waitFor {evaluate("window.pbBridgeTest!=='pending'")=="true"}
            assertEquals("\"authenticated\"",evaluate("window.pbBridgeTest"))
            evaluate("history.pushState({},'', '/cuenta');dispatchEvent(new PopStateEvent('popstate'));location.reload();true")
            waitFor {evaluate("Boolean(document.querySelector('h1') && document.body.innerText.includes('Mis datos'))")=="true"}
            assertFalse("El bearer no existe en almacenamiento web",evaluate("JSON.stringify([Object.keys(localStorage),Object.keys(sessionStorage)]).includes('sessionToken')")=="true")
            evaluate("window.pbBridgeTest='pending';window.Capacitor.nativePromise('BarriosSession','request',{method:'POST',path:'auth/logout',body:'{}'}).then(()=>window.pbBridgeTest='loggedOut').catch(()=>window.pbBridgeTest='failed');true")
            waitFor {evaluate("window.pbBridgeTest!=='pending'")=="true"}
            assertEquals("\"loggedOut\"",evaluate("window.pbBridgeTest"))
        }
        fixture.delete()
    }
}
