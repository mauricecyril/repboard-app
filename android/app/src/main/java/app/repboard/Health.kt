package app.repboard

import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.RequiresApi
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.BodyFatRecord
import androidx.health.connect.client.records.BodyWaterMassRecord
import androidx.health.connect.client.records.BoneMassRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.LeanBodyMassRecord
import androidx.health.connect.client.records.MealType
import androidx.health.connect.client.records.NutritionRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.metadata.Device
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.units.Energy
import androidx.health.connect.client.units.Mass
import androidx.health.connect.client.units.Percentage
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.abs
import kotlin.reflect.KClass
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** Weigh-ins from openScale and Health Connect, workouts to Health Connect, and heart rate for finished workouts. */
class Health(private val act: MainActivity, private val emit: (String, String) -> Unit) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val scale = Scale(act)
    private val connect: Connect? = if (Build.VERSION.SDK_INT >= 28) Connect(act) else null
    private val scaleGate = act.registerForActivityResult(ActivityResultContracts.RequestPermission()) { check() }
    private val connectGate: ActivityResultLauncher<Set<String>>? = if (Build.VERSION.SDK_INT >= 28) act.registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { check() } else null

    fun check(note: String? = null) { scope.launch {
        val o = JSONObject(); val app = scale.app()
        val state = withContext(Dispatchers.IO) { scale.state(app) }
        o.put("scale", state).put("users", if (state == "ok") withContext(Dispatchers.IO) { scale.users(app!!) } else JSONArray())
        val c = connect; val on = if (Build.VERSION.SDK_INT >= 28) c?.state() ?: "none" else "none"
        val has = if (on == "ok" && Build.VERSION.SDK_INT >= 28) runCatching { c!!.granted() }.getOrDefault(emptySet()) else emptySet()
        o.put("connect", on).put("canRead", Connect.WEIGHT in has).put("canWrite", Connect.WORKOUT in has).put("canHeart", Connect.HEART in has)
            .put("canBurn", has.containsAll(Connect.BURN)).put("canMeals", Connect.MEALS in has).put("canOthers", Connect.OTHERS in has).put("canWeigh", Connect.WEIGH in has).put("canFeed", Connect.FEED in has)
        if (note != null) o.put("note", note)
        emit("health", o.toString())
    } }
    fun askScale() { scale.app()?.let { runCatching { scaleGate.launch("$it.READ_WRITE_DATA") } } }
    fun askConnect(read: Boolean, write: Boolean, heart: Boolean) {
        val want = buildSet { if (read) { add(Connect.WEIGHT); add(Connect.FAT); addAll(Connect.MORE) }; if (write) { add(Connect.WORKOUT); addAll(Connect.BURN) }; if (heart) add(Connect.HEART) }
        if (want.isNotEmpty()) runCatching { connectGate?.launch(want) }.onFailure { check("Health Connect did not open.") }
    }
    /** Permissions by name: meals, others, weigh, feed. */
    fun askFor(names: String) {
        val want = names.split(',').flatMap { when (it) { "meals" -> listOf(Connect.MEALS); "others" -> listOf(Connect.OTHERS); "weigh" -> listOf(Connect.WEIGH, Connect.FATTEN); "feed" -> listOf(Connect.FEED); else -> emptyList() } }.toSet()
        if (want.isNotEmpty()) runCatching { connectGate?.launch(want) }.onFailure { check("Health Connect did not open.") }
    }
    /** Meals and workouts that other apps saved in the last 30 days. */
    fun pullMore(meals: Boolean, others: Boolean) { if (Build.VERSION.SDK_INT >= 28) scope.launch {
        if (meals) runCatching { connect!!.meals() }.onSuccess { emit("meals", it.toString()) }.onFailure { check("Your meals could not be read. Check that Repboard still has permission.") }
        if (others) runCatching { connect!!.others() }.onSuccess { emit("others", it.toString()) }.onFailure { check("Workouts from other apps could not be read. Check that Repboard still has permission.") }
    } }
    fun send(json: String) { if (Build.VERSION.SDK_INT >= 28) scope.launch { runCatching { connect!!.send(JSONObject(json)) }.onFailure { check("That was saved here but not in Health Connect.") } } }
    fun pullBody(user: String, fromConnect: Boolean) { scope.launch {
        val out = JSONArray(); var bad = false
        if (user.isNotEmpty()) withContext(Dispatchers.IO) { runCatching { scale.read(user) } }.onSuccess { l -> l.forEach { out.put(it) } }.onFailure { bad = true }
        if (fromConnect && Build.VERSION.SDK_INT >= 28) runCatching { connect!!.body() }.onSuccess { l -> l.forEach { out.put(it) } }.onFailure { bad = true }
        if (bad && out.length() == 0) check("Your weigh-ins could not be read. Check that Repboard still has permission.") else emit("body", out.toString())
    } }
    fun write(json: String) { if (Build.VERSION.SDK_INT >= 28) scope.launch { runCatching { connect!!.write(JSONObject(json)) }.onFailure { check("The workout was saved here but not in Health Connect.") } } }
    fun pullHeart(json: String) { if (Build.VERSION.SDK_INT >= 28) scope.launch { runCatching { connect!!.heart(JSONArray(json)) }.onSuccess { if (it.length() > 0) emit("heart", it.toString()) } } }
    fun close() = scope.cancel()
}

/** openScale shares its data through a content provider, from version 3.1.3 on. */
class Scale(private val ctx: Context) {
    private fun uri(app: String, path: String) = Uri.parse("content://$app.provider/$path")
    fun app() = APPS.firstOrNull { runCatching { ctx.packageManager.getPackageInfo(it, 0) }.isSuccess }
    fun state(app: String?): String {
        if (app == null) return "none"
        // An openScale that is too old does not declare the permission in its current form or answer the meta path.
        val known = runCatching { ctx.packageManager.getPermissionInfo("$app.READ_WRITE_DATA", 0) }.isSuccess
        if (!known) return "old"
        if (ctx.checkSelfPermission("$app.READ_WRITE_DATA") != PackageManager.PERMISSION_GRANTED) return "ask"
        val api = runCatching { ctx.contentResolver.query(uri(app, "meta"), null, null, null, null)?.use { c -> if (c.moveToFirst()) c.getInt(c.getColumnIndexOrThrow("apiVersion")) else 0 } }.getOrNull() ?: 0
        return if (api >= 3) "ok" else "old"
    }
    fun users(app: String) = JSONArray().apply {
        runCatching { ctx.contentResolver.query(uri(app, "users"), null, null, null, null)?.use { c ->
            val id = c.getColumnIndexOrThrow("_ID"); val name = c.getColumnIndexOrThrow("username")
            while (c.moveToNext()) put(JSONObject().put("id", "$app#${c.getLong(id)}").put("name", c.getString(name) ?: "User ${c.getLong(id)}"))
        } }
    }
    fun read(user: String): List<JSONObject> {
        val app = user.substringBefore('#'); val id = user.substringAfter('#').toLong(); require(app in APPS)
        val c = ctx.contentResolver.query(uri(app, "measurements/$id"), null, null, null, null) ?: error("No answer from openScale")
        return c.use { val at = it.getColumnIndexOrThrow("datetime"); val v = it.getColumnIndexOrThrow("values_json"); buildList { while (it.moveToNext()) weighIn(it.getLong(at), it.getString(v))?.let(::add) } }
    }
    companion object { val APPS = listOf("", ".oss", ".light", ".pro", ".beta", ".debug").map { "com.health.openscale$it" } }
}

/** One openScale measurement as the web app wants it, or nothing when it holds no weight. */
fun weighIn(ms: Long, values: String?): JSONObject? {
    val l = runCatching { JSONArray(values ?: return null) }.getOrNull() ?: return null
    fun get(id: String) = (0 until l.length()).mapNotNull { l.optJSONObject(it) }.firstOrNull { it.optString("identity") == id }
    val w = get("builtin.weight")?.optDouble("value") ?: return null
    if (!w.isFinite() || w !in 20.0..400.0) return null
    val o = JSONObject().put("at", iso(ms)).put("kg", w).put("src", "openscale")
    // Fat, water and muscle are a share of body weight, unless the unit says they are a mass.
    for ((id, name) in listOf("body_fat" to "fat", "water" to "water", "muscle" to "muscle")) get("builtin.$id")?.let { f -> val u = f.optString("unit"); val v = f.optDouble("value"); val p = if (u.contains("%") || u.contains("PERCENT", true) || u.isEmpty()) v else v / w * 100; if (p.isFinite() && p > 0) o.put(name, p) }
    for ((id, name) in listOf("lbm" to "lean", "bone" to "bone", "visceral_fat" to "visc", "impedance" to "ohm")) get("builtin.$id")?.optDouble("value")?.takeIf { it.isFinite() && it > 0 }?.let { o.put(name, it) }
    // Everything else goes along as it is, so the web app can name it. Builtin and scale types are known there, and the user's own types need their name.
    val all = JSONArray(); for (i in 0 until l.length()) { val m = l.optJSONObject(i) ?: continue; val id = m.optString("identity"); val v = m.optDouble("value"); if (id.isEmpty() || !v.isFinite() || id in OWN) continue; all.put(JSONObject().put("identity", id).put("unit", m.optString("unit")).put("value", v).apply { if (!id.startsWith("builtin.") && !id.startsWith("ble.")) put("name", m.optString("name", id)) }) }
    if (all.length() > 0) o.put("all", all)
    return o
}
private val OWN = setOf("weight", "body_fat", "water", "muscle", "lbm", "bone", "visceral_fat", "impedance").map { "builtin.$it" }
private fun iso(ms: Long) = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US).apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date(ms))

/** At most [most] evenly spaced readings, each as [seconds from the start, beats per minute]. */
fun thin(l: List<Pair<Long, Long>>, start: Long, most: Int = 600) = JSONArray().apply { val step = maxOf(1, (l.size + most - 1) / most); l.sortedBy { it.first }.filterIndexed { i, _ -> i % step == 0 }.forEach { put(JSONArray().put((it.first - start) / 1000).put(it.second)) } }

/** The library supports Android 9 and newer, so everything that touches it stays in here. */
class Connect(private val ctx: Context) {
    private val client by lazy { HealthConnectClient.getOrCreate(ctx) }
    @RequiresApi(28) fun state() = when (HealthConnectClient.getSdkStatus(ctx)) { HealthConnectClient.SDK_AVAILABLE -> "ok"; HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update"; else -> "none" }
    @RequiresApi(28) suspend fun granted() = client.permissionController.getGrantedPermissions()
    @RequiresApi(28) private suspend fun <T : Record> all(k: KClass<T>, from: Instant, to: Instant): List<T> {
        val out = mutableListOf<T>(); var page: String? = null
        do { val r = client.readRecords(ReadRecordsRequest(k, TimeRangeFilter.between(from, to), pageToken = page)); out += r.records; page = r.pageToken } while (page != null && out.size < 20_000)
        return out
    }
    /** Health Connect lets an app read the 30 days before it was given permission. */
    @RequiresApi(28) suspend fun body(): List<JSONObject> {
        val to = Instant.now(); val from = to.minusSeconds(30L * 86400)
        val has = granted(); val fat = if (FAT in has) all(BodyFatRecord::class, from, to) else emptyList()
        val lean = if (LEAN in has) all(LeanBodyMassRecord::class, from, to).map { it.time to it.mass.inKilograms } else emptyList()
        val water = if (WATER in has) all(BodyWaterMassRecord::class, from, to).map { it.time to it.mass.inKilograms } else emptyList()
        val bone = if (BONE in has) all(BoneMassRecord::class, from, to).map { it.time to it.mass.inKilograms } else emptyList()
        /** The reading that belongs to a weigh-in is within ten minutes of it. */
        fun near(l: List<Pair<Instant, Double>>, t: Instant) = l.minByOrNull { abs(it.first.epochSecond - t.epochSecond) }?.takeIf { abs(it.first.epochSecond - t.epochSecond) < 600 }?.second
        return all(WeightRecord::class, from, to).filter { it.metadata.dataOrigin.packageName != ctx.packageName }.map { w ->
            val o = JSONObject().put("at", iso(w.time.toEpochMilli())).put("kg", w.weight.inKilograms).put("src", "connect")
            fat.minByOrNull { abs(it.time.epochSecond - w.time.epochSecond) }?.takeIf { abs(it.time.epochSecond - w.time.epochSecond) < 600 }?.let { o.put("fat", it.percentage.value) }
            near(lean, w.time)?.let { o.put("lean", it) }; near(bone, w.time)?.let { o.put("bone", it) }; near(water, w.time)?.let { o.put("water", it / w.weight.inKilograms * 100) }
            o
        }
    }
    /** Two apps may report the same workout, so the one with the most readings is used. */
    @RequiresApi(28) suspend fun heart(sessions: JSONArray) = JSONArray().apply {
        for (i in 0 until sessions.length()) {
            val s = sessions.getJSONObject(i); val a = s.getLong("start"); val b = s.getLong("end"); if (b <= a) continue
            val best = all(HeartRateRecord::class, Instant.ofEpochMilli(a), Instant.ofEpochMilli(b)).groupBy { it.metadata.dataOrigin.packageName }
                .map { (_, r) -> r.flatMap { it.samples }.map { it.time.toEpochMilli() to it.beatsPerMinute }.filter { it.first in a..b } }.maxByOrNull { it.size } ?: continue
            if (best.size > 1) put(JSONObject().put("id", s.getString("id")).put("s", thin(best, a)))
        }
    }
    @RequiresApi(28) suspend fun write(o: JSONObject) {
        val a = Instant.ofEpochMilli(o.getLong("start")); val b = Instant.ofEpochMilli(o.getLong("end")); val z = ZoneId.systemDefault().rules
        val type = when (o.optString("focus")) {
            "hiit", "lean" -> ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING
            "strength" -> ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING
            "abs" -> ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS
            "mobility", "recovery" -> ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING
            else -> ExerciseSessionRecord.EXERCISE_TYPE_OTHER_WORKOUT
        }
        val id = o.getString("id"); val v = System.currentTimeMillis()
        fun meta(part: String) = Metadata.activelyRecorded(device = Device(type = Device.TYPE_PHONE), clientRecordId = id + part, clientRecordVersion = v)
        // Food apps such as MyFitnessPal only count a workout that comes with its calories.
        val all = o.optDouble("kcal"); val extra = o.optDouble("extra"); val burn = if (all > 0 && extra > 0 && granted().containsAll(BURN)) listOf(
            TotalCaloriesBurnedRecord(startTime = a, startZoneOffset = z.getOffset(a), endTime = b, endZoneOffset = z.getOffset(b), energy = Energy.kilocalories(all), metadata = meta("-total")),
            ActiveCaloriesBurnedRecord(startTime = a, startZoneOffset = z.getOffset(a), endTime = b, endZoneOffset = z.getOffset(b), energy = Energy.kilocalories(extra), metadata = meta("-active")),
        ) else emptyList()
        client.insertRecords(burn + listOf(ExerciseSessionRecord(
            startTime = a, startZoneOffset = z.getOffset(a), endTime = b, endZoneOffset = z.getOffset(b), exerciseType = type, title = o.optString("title"), notes = o.optString("notes").ifBlank { null },
            metadata = meta(""),
        )))
    }
    private fun ours(r: Record) = r.metadata.dataOrigin.packageName == ctx.packageName
    @RequiresApi(28) suspend fun meals() = JSONArray().apply {
        val to = Instant.now(); val zone = ZoneId.systemDefault()
        for (r in all(NutritionRecord::class, to.minusSeconds(30L * 86400), to.plusSeconds(86400))) {
            if (ours(r)) continue; val p = r.protein?.inGrams ?: 0.0; val c = r.totalCarbohydrate?.inGrams ?: 0.0; val f = r.totalFat?.inGrams ?: 0.0; val k = r.energy?.inKilocalories ?: (p * 4 + c * 4 + f * 9); if (k <= 0) continue
            val at = r.startTime.atZone(r.startZoneOffset ?: zone)
            // An app that does not say which meal it was leaves the time of day to go by.
            val m = when (r.mealType) { MealType.MEAL_TYPE_BREAKFAST -> 0; MealType.MEAL_TYPE_LUNCH -> 1; MealType.MEAL_TYPE_DINNER -> 2; MealType.MEAL_TYPE_SNACK -> 3; else -> when (at.hour) { in 5..10 -> 0; in 11..14 -> 1; in 17..21 -> 2; else -> 3 } }
            put(JSONObject().put("id", "hc-" + r.metadata.id).put("d", at.toLocalDate().toString()).put("m", m).put("n", r.name ?: "").put("k", k).put("p", p).put("c", c).put("f", f).put("b", r.dietaryFiber?.inGrams ?: 0.0))
        }
    }
    @RequiresApi(28) suspend fun others() = JSONArray().apply {
        val to = Instant.now(); for (r in all(ExerciseSessionRecord::class, to.minusSeconds(30L * 86400), to)) if (!ours(r)) put(JSONObject().put("start", r.startTime.toEpochMilli()).put("end", r.endTime.toEpochMilli()).put("type", r.exerciseType).put("title", r.title ?: ""))
    }
    /** Weigh-ins and foods from here. The ids let a later change replace the earlier record. */
    @RequiresApi(28) suspend fun send(o: JSONObject) {
        val has = granted(); val v = System.currentTimeMillis(); val now = Instant.now(); val z = ZoneId.systemDefault().rules; val out = mutableListOf<Record>()
        fun meta(id: String) = Metadata.manualEntry(clientRecordId = id, clientRecordVersion = v)
        fun list(k: String) = o.optJSONArray(k)?.let { l -> (0 until l.length()).map { l.getJSONObject(it) } } ?: emptyList()
        if (WEIGH in has) for (w in list("weigh")) {
            val t = Instant.ofEpochMilli(w.getLong("t")); if (t > now) continue; val id = "repboard-w-${w.getLong("t")}"
            out += WeightRecord(time = t, zoneOffset = z.getOffset(t), weight = Mass.kilograms(w.getDouble("kg")), metadata = meta(id))
            val fat = w.optDouble("fat"); if (fat > 0 && fat <= 100 && FATTEN in has) out += BodyFatRecord(time = t, zoneOffset = z.getOffset(t), percentage = Percentage(fat), metadata = meta("$id-fat"))
        }
        if (FEED in has) {
            for (f in list("food")) {
                val m = f.getInt("m"); val at = LocalDate.parse(f.getString("d")).atTime(intArrayOf(8, 12, 18, 15)[m.coerceIn(0, 3)], 0).atZone(ZoneId.systemDefault()).toInstant(); val a = if (at > now.minusSeconds(120)) now.minusSeconds(120) else at; val b = a.plusSeconds(60)
                out += NutritionRecord(startTime = a, startZoneOffset = z.getOffset(a), endTime = b, endZoneOffset = z.getOffset(b), name = f.getString("n"), energy = Energy.kilocalories(f.getDouble("k")), protein = Mass.grams(f.getDouble("p")), totalCarbohydrate = Mass.grams(f.getDouble("c")), totalFat = Mass.grams(f.getDouble("f")),
                    dietaryFiber = f.optDouble("b").takeIf { it > 0 }?.let { Mass.grams(it) }, mealType = intArrayOf(MealType.MEAL_TYPE_BREAKFAST, MealType.MEAL_TYPE_LUNCH, MealType.MEAL_TYPE_DINNER, MealType.MEAL_TYPE_SNACK)[m.coerceIn(0, 3)], metadata = meta("repboard-f-${f.getString("id")}"))
            }
            val gone = o.optJSONArray("drop")?.let { l -> (0 until l.length()).map { "repboard-f-${l.getString(it)}" } } ?: emptyList()
            if (gone.isNotEmpty()) client.deleteRecords(NutritionRecord::class, emptyList(), gone)
        }
        out.chunked(500).forEach { client.insertRecords(it) }
    }
    companion object {
        const val MEALS = "android.permission.health.READ_NUTRITION"; const val OTHERS = "android.permission.health.READ_EXERCISE"; const val WEIGH = "android.permission.health.WRITE_WEIGHT"; const val FATTEN = "android.permission.health.WRITE_BODY_FAT"; const val FEED = "android.permission.health.WRITE_NUTRITION"
        val BURN = setOf("android.permission.health.WRITE_TOTAL_CALORIES_BURNED", "android.permission.health.WRITE_ACTIVE_CALORIES_BURNED")
        const val WEIGHT = "android.permission.health.READ_WEIGHT"; const val FAT = "android.permission.health.READ_BODY_FAT"
        const val LEAN = "android.permission.health.READ_LEAN_BODY_MASS"; const val WATER = "android.permission.health.READ_BODY_WATER_MASS"; const val BONE = "android.permission.health.READ_BONE_MASS"
        val MORE = setOf(LEAN, WATER, BONE)
        const val HEART = "android.permission.health.READ_HEART_RATE"; const val WORKOUT = "android.permission.health.WRITE_EXERCISE"
    }
}
