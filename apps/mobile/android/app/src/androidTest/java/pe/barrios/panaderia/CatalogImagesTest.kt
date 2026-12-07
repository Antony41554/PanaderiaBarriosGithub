package pe.barrios.panaderia

import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/** Read-only regression on the distributed release APK, real public API and Android WebView. */
@RunWith(AndroidJUnit4::class)
class CatalogImagesTest {
    @Test fun publicCatalogImagesDecodeAcrossPagesAndDetail() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            fun evaluate(script: String): String {
                val result = AtomicReference<String>(); val latch = CountDownLatch(1)
                scenario.onActivity { activity ->
                    activity.bridge.webView.evaluateJavascript(script) { result.set(it); latch.countDown() }
                }
                assertTrue("El WebView no respondió", latch.await(20, TimeUnit.SECONDS))
                return result.get()
            }
            fun waitFor(message: String, predicate: () -> Boolean) {
                val deadline = System.currentTimeMillis() + 90000
                while (System.currentTimeMillis() < deadline) {
                    if (predicate()) return
                    Thread.sleep(500)
                }
                fail(message)
            }
            waitFor("No cargó la aplicación") { evaluate("Boolean(document.querySelector('h1') && window.Capacitor)") == "true" }
            evaluate("history.pushState({},'', '/catalogo');dispatchEvent(new PopStateEvent('popstate'));true")
            waitFor("No cargó el catálogo") { evaluate("document.querySelectorAll('.product-card').length>0") == "true" }
            val expected = AtomicReference<Int>(0)
            evaluate("window.pbImageCount=null;window.Capacitor.nativePromise('BarriosSession','request',{method:'GET',path:'public/sites'}).then(r=>{const s=JSON.parse(r.body).items[0].id;return window.Capacitor.nativePromise('BarriosSession','request',{method:'GET',path:'public/catalog?siteId='+s+'&pageSize=100'})}).then(r=>{const d=JSON.parse(r.body);window.pbImageCount=d.items.length;window.pbImageProbe='loading';const image=new Image();image.onload=()=>window.pbImageProbe='decoded';image.onerror=()=>window.pbImageProbe='blocked';image.src=r.serverUrl+d.items[0].imageUrl;window.pbImageProbeElement=image});true")
            waitFor("No se obtuvo el total público") { evaluate("Number.isInteger(window.pbImageCount)") == "true" }
            waitFor("No respondió la carga de imagen pública") { evaluate("window.pbImageProbe!=='loading'") == "true" }
            assertEquals("Imagen no decodificada por el WebView", "\"decoded\"", evaluate("window.pbImageProbe"))
            expected.set(evaluate("window.pbImageCount").toInt())
            assertTrue("El catálogo debe incluir fotos reales", expected.get() > 0)
            var seen = 0; var pageNumber = 1
            do {
                val count = evaluate("document.querySelectorAll('.product-card').length").toInt()
                for (i in 0 until count) {
                    val image = "document.querySelectorAll('.product-card')[$i].querySelector('.product-image img')"
                    waitFor("No apareció fotografía en página $pageNumber, posición $i") { evaluate("Boolean(document.querySelectorAll('.product-card')[$i]?.querySelector('.product-image img'))") == "true" }
                    assertEquals("La URL debe apuntar al servidor HTTPS", "true", evaluate("$image.src.startsWith('https://panaderiabarrios.onrender.com/api/v1/public/images/')"))
                    evaluate("$image.scrollIntoView({block:'center'});true")
                    waitFor("Imagen de catálogo bloqueada o sin decodificar: página $pageNumber, posición $i") {
                        evaluate("$image.complete") == "true"
                    }
                    assertEquals("Imagen no decodificada: página $pageNumber, posición $i", "true", evaluate("$image.naturalWidth>0 && $image.naturalHeight>0"))
                    seen++
                }
                if (pageNumber == 1) {
                    evaluate("document.querySelector('.product-card').scrollIntoView({block:'start'});true")
                    val instrumentation = InstrumentationRegistry.getInstrumentation()
                    val screenshot = instrumentation.uiAutomation.takeScreenshot()
                    val target = java.io.File(instrumentation.targetContext.getExternalFilesDir(null), "catalog-images.png")
                    target.outputStream().use { screenshot.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
                    screenshot.recycle()
                }
                val next = "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Siguiente')"
                if (evaluate("!$next || $next.disabled") == "true") break
                val previous = evaluate("document.querySelector('.product-card h2').textContent")
                evaluate("$next.click();true")
                waitFor("No cambió la página del catálogo") { evaluate("Boolean(document.querySelector('.product-card h2'))") == "true" && evaluate("document.querySelector('.product-card h2').textContent") != previous }
                pageNumber++
            } while (pageNumber <= 20)
            assertEquals("Cobertura del catálogo completo", expected.get().toInt(), seen)
            println("PB_IMAGE_COVERAGE=$seen")
            evaluate("document.querySelector('.product-card .product-image').click();true")
            waitFor("No cargó el detalle") { evaluate("Boolean(document.querySelector('.product-card.product-detail img'))") == "true" }
            val detail = "document.querySelector('.product-card.product-detail img')"
            evaluate("$detail.scrollIntoView({block:'center'});true")
            waitFor("La imagen de detalle no cargó") { evaluate("$detail.complete") == "true" }
            assertEquals("Imagen de detalle decodificada", "true", evaluate("$detail.naturalWidth>0"))
            assertEquals("Sin desplazamiento horizontal", "false", evaluate("document.documentElement.scrollWidth>innerWidth"))
        }
    }
}
