import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The watch and phone apps share one id and one signing key, which Google Play asks for.
val keys = Properties().apply { rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) } }

android {
    namespace = "app.repboard.watch"
    compileSdk = 36
    defaultConfig {
        applicationId = "app.repboard"
        // Wear OS 3, which the first Pixel Watch is newer than.
        minSdk = 30
        targetSdk = 36
        versionCode = 100003
        versionName = "1.2.0"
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
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
}

dependencies { testImplementation("junit:junit:4.13.2") }
