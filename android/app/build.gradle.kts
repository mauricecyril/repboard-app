import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Point keystore.properties (not in git) at your signing key. Without it, release builds use the debug key.
val keys = Properties().apply { rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) } }

android {
    namespace = "app.repboard"
    compileSdk = 36
    defaultConfig {
        applicationId = "app.repboard"
        minSdk = 24
        targetSdk = 36
        versionCode = 16
        versionName = "1.13.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    signingConfigs {
        if (keys.isNotEmpty()) create("release") {
            storeFile = file(keys.getProperty("storeFile")); storePassword = keys.getProperty("storePassword")
            keyAlias = keys.getProperty("keyAlias"); keyPassword = keys.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true; isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
}

// The web app is built by Vite and shipped inside the APK.
val copyWeb by tasks.registering(Sync::class) {
    val dist = rootProject.file("../dist")
    from(dist) { exclude("sw.js", "manifest.webmanifest") }
    into(layout.projectDirectory.dir("src/main/assets/www"))
    doFirst { check(dist.resolve("index.html").exists()) { "Run `npm run build` in the project root first." } }
}
tasks.named("preBuild") { dependsOn(copyWeb) }

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.activity:activity-ktx:1.11.0")
    // The Cast library brings an old Fragment version that breaks permission results.
    implementation("androidx.fragment:fragment:1.8.9")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.mediarouter:mediarouter:1.8.1")
    implementation("com.google.android.gms:play-services-cast-framework:22.1.0")
    implementation("org.java-websocket:Java-WebSocket:1.6.0")
    implementation("androidx.health.connect:connect-client:1.1.0")
    // Garmin's ANT+ library, version 3.9.0. Its license is beside it.
    implementation(files("libs/antpluginlib_3-9-0.aar"))
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    testImplementation("org.json:json:20250517")
    testImplementation("junit:junit:4.13.2")
}
