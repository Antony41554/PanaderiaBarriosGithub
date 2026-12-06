package pe.barrios.shared

import android.app.Activity
import android.content.MutableContextWrapper
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.CustomCredential
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import org.json.JSONObject

object GoogleIdentity {
    suspend fun verify(activity: Activity, api: ApiClient, purpose: String, currentPassword: String?, contextId: String?): JSONObject {
        require(purpose in setOf("REGISTER","RECOVER","LINK"))
        val challenge=api.request("POST","auth/google/challenge",JSONObject().put("purpose",purpose).toString(),contextId).requireSuccess()
        val option=GetSignInWithGoogleOption.Builder(challenge.getString("clientId")).setNonce(challenge.getString("nonce")).build()
        val request=GetCredentialRequest.Builder().addCredentialOption(option).build()
        val credential=CredentialManager.create(activity).getCredential(MutableContextWrapper(activity),request).credential
        require(credential is CustomCredential && credential.type==GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL)
        val token=GoogleIdTokenCredential.createFrom(credential.data).idToken
        val body=JSONObject().put("challengeId",challenge.getString("id")).put("credential",token).put("transport","NATIVE")
        currentPassword?.let { body.put("currentPassword",it) }
        return api.request("POST","auth/google/verify",body.toString(),contextId).requireSuccess()
    }
}
