package pe.barrios.shared

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.ResponseBody
import okhttp3.HttpUrl.Companion.toHttpUrl
import org.json.JSONObject
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.http.*
import java.io.IOException
import java.util.concurrent.TimeUnit

interface WireApi {
    @Multipart @POST("files/images") suspend fun image(@HeaderMap headers:Map<String,String>,@Part file:okhttp3.MultipartBody.Part):Response<ResponseBody>
    @GET suspend fun get(@Url url: String, @HeaderMap headers: Map<String,String>): Response<ResponseBody>
    @POST suspend fun post(@Url url: String, @HeaderMap headers: Map<String,String>, @Body body: RequestBody): Response<ResponseBody>
    @PATCH suspend fun patch(@Url url: String, @HeaderMap headers: Map<String,String>, @Body body: RequestBody): Response<ResponseBody>
    @PUT suspend fun put(@Url url: String, @HeaderMap headers: Map<String,String>, @Body body: RequestBody): Response<ResponseBody>
}
data class ApiReply(val status: Int, val body: String) {
    fun json(): JSONObject = JSONObject(body)
    fun requireSuccess(): JSONObject {
        if (status !in 200..299) throw ApiFailure(status, json().optString("code"), json().optString("message", "No se pudo completar la solicitud."))
        return json()
    }
}
class ApiFailure(val status: Int, val code: String, message: String): IOException(message)

/** Shared Retrofit authority; no independent business rules or offline command queue. */
class ApiClient(context: Context, server: String, private val debug: Boolean) {
    val vault = SessionVault(context)
    private val origin = server.trimEnd('/').toHttpUrl()
    private val base = (server.trimEnd('/') + "/api/v1/").toHttpUrl()
    init { require(origin.scheme == "https" || debug && origin.host in setOf("10.0.2.2", "127.0.0.1", "localhost")) }
    private val client = OkHttpClient.Builder().connectTimeout(15, TimeUnit.SECONDS).readTimeout(40, TimeUnit.SECONDS)
        .callTimeout(45, TimeUnit.SECONDS).retryOnConnectionFailure(false).followRedirects(false).build()
    private val wire = Retrofit.Builder().baseUrl(base).client(client).build().create(WireApi::class.java)
    suspend fun request(method: String, path: String, body: String = "{}", contextId: String? = null, key: String? = null): ApiReply = withContext(Dispatchers.IO) {
        require(!path.startsWith("/") && !path.contains("..") && !path.contains(":") && !path.contains("\\"))
        val url = requireNotNull(base.resolve(path))
        require(url.scheme == base.scheme && url.host == base.host && url.port == base.port && url.encodedPath.startsWith("/api/v1/"))
        val headers = mutableMapOf("Origin" to origin.toString().trimEnd('/'))
        vault.get("session")?.let { headers["Authorization"] = "Bearer $it" }
        vault.get("proof")?.let { headers["x-identity-proof"] = it }
        contextId?.let { headers["x-context-id"] = it }
        key?.let { headers["idempotency-key"] = it }
        val data = body.toRequestBody("application/json".toMediaType())
        val result = when(method) {"GET" -> wire.get(url.toString(), headers); "POST" -> wire.post(url.toString(),headers,data); "PATCH" -> wire.patch(url.toString(),headers,data); "PUT" -> wire.put(url.toString(),headers,data); else -> throw IllegalArgumentException("Método no permitido")}
        val text = (if(result.isSuccessful) result.body() else result.errorBody())?.string() ?: "{}"
        if(result.code() == 401 && path != "auth/native/login") clearCredentials()
        val json = runCatching { JSONObject(text) }.getOrNull()
        if(result.isSuccessful && path == "auth/native/login") { clearCredentials(); vault.put("session", requireNotNull(json).getString("sessionToken")); json.remove("sessionToken") }
        if(result.isSuccessful && path == "auth/google/verify") { json?.optString("identityToken")?.takeIf { it.isNotEmpty() }?.let { vault.put("proof",it) };json?.remove("identityToken") }
        if(result.isSuccessful && path in setOf("auth/logout", "auth/password", "auth/recover")) clearCredentials()
        if(result.isSuccessful && path in setOf("auth/register", "auth/google/link")) vault.remove("proof")
        ApiReply(result.code(),json?.toString() ?: text)
    }
    private fun clearCredentials(){listOf("session","proof","context","site").forEach(vault::remove)}
    suspend fun uploadImage(bytes:ByteArray,mime:String,contextId:String?):ApiReply = withContext(Dispatchers.IO) {
        require(bytes.size<=5*1024*1024 && mime in setOf("image/png","image/jpeg","image/webp"))
        val headers=mutableMapOf<String,String>()
        vault.get("session")?.let{headers["Authorization"]="Bearer $it"}
        contextId?.let{headers["x-context-id"]=it}
        val part=okhttp3.MultipartBody.Part.createFormData("file","imagen",bytes.toRequestBody(mime.toMediaType()))
        val result=wire.image(headers,part)
        ApiReply(result.code(),(if(result.isSuccessful)result.body() else result.errorBody())?.string()?:"{}")
    }
    suspend fun pdf(id: String, contextId: String?): ByteArray = withContext(Dispatchers.IO) {
        require(Regex("^[a-fA-F0-9-]{36}$").matches(id))
        val request=okhttp3.Request.Builder().url(base.resolve("sales/$id/receipt.pdf")!!)
        vault.get("session")?.let { request.header("Authorization","Bearer $it") }
        contextId?.let { request.header("x-context-id",it) }
        client.newCall(request.build()).execute().use { response ->
            if(!response.isSuccessful) throw IOException("No se pudo obtener el documento informativo.")
            val bytes=response.body?.bytes() ?: throw IOException("Documento vacío")
            require(bytes.size < 10*1024*1024 && String(bytes.copyOfRange(0,minOf(5,bytes.size)))=="%PDF-")
            bytes
        }
    }
}
