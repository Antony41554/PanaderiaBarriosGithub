package pe.barrios.operaciones

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.assertIsDisplayed
import androidx.lifecycle.ViewModelProvider
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import java.io.File

class OperationsUiTest {
    @get:Rule val ui = createAndroidComposeRule<MainActivity>()
    @Test fun nativeViewModelLoginSiteAndOrdersRenderActualData() {
        lateinit var model:BarriosModel
        ui.runOnUiThread { model=ViewModelProvider(ui.activity)[BarriosModel::class.java] }
        ui.waitUntil(90000){!model.busy}
        val fixture=File(ui.activity.filesDir,"integration-ui.json")
        check(fixture.exists()){ "Falta fixture privada de interfaz" }
        val account=JSONObject(fixture.readText());fixture.delete()
        // Exercise the real ViewModel used by the login button without entering a secret
        // in Compose semantics, assertion dumps, shell arguments or screenshots.
        ui.runOnUiThread { model.login(account.getString("email"),account.getString("password")) }
        ui.waitUntil(90000){!model.busy&&model.screen==Screen.EXPERIENCE}
        val site=model.sites.first{it.getString("code")=="CENTRO"}
        ui.onNodeWithText("Trabajar en "+site.getString("name")).performClick()
        ui.waitUntil(90000){!model.busy&&model.screen==Screen.HOME}
        ui.onNodeWithText("Pedidos").performClick()
        ui.waitUntil(90000){!model.busy&&model.screen==Screen.ORDERS}
        ui.onNodeWithText("Actualizar").assertIsDisplayed()
        check(model.orders.isNotEmpty()){ "El listado debe contener los pedidos persistentes de ejemplo" }
        ui.runOnUiThread { model.logout() }
        ui.waitUntil(90000){!model.busy&&model.screen==Screen.LOGIN}
        ui.onNodeWithText("Iniciar sesión").assertIsDisplayed()
    }
}
