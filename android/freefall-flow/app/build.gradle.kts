plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val defaultBaseUrl: String = (
    providers.gradleProperty("captus.baseUrl").orNull?.takeIf { it.isNotBlank() }
        ?: providers.environmentVariable("CAPTUS_BASE_URL").orNull
        ?: ""
    ).trim()

android {
    namespace = "dev.freefall.mobile"
    compileSdk = 34

    defaultConfig {
        applicationId = "dev.freefall.flow"
        minSdk = 30
        targetSdk = 34
        versionCode = 3
        versionName = "0.3.0"
        buildConfigField("String", "DEFAULT_BASE_URL", "\"" + defaultBaseUrl.replace("\"", "") + "\"")
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
        }
        release {
            isMinifyEnabled = false
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    lint {
        abortOnError = true
        warningsAsErrors = false
        checkReleaseBuilds = false
        disable += setOf("MissingTranslation", "ObsoleteSdkInt")
    }

    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

dependencies {
    // Runtime has ZERO third-party dependencies: only the Android framework + Kotlin stdlib.
    testImplementation("junit:junit:4.13.2")
    // android.jar's org.json is a stub on the JVM; the real implementation is needed for unit tests only.
    testImplementation("org.json:json:20240303")
}
