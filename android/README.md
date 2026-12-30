# Depo3 Android kabuğu

Bu klasör, web tabanlı Three.js oyununu Android WebView içinde çalıştıran yerel Android uygulamasıdır. GitHub Actions iş akışı kök dizindeki oyun dosyalarını Android assets klasörüne kopyalar ve AAB üretir.

- Paket kimliği: `com.depo3.game` (yayın öncesi kesinleştirilmeli)
- Minimum Android: API 23
- Derleme: Java 17 + Android Gradle Plugin 8.7.3
- İlk AAB: imzasız release bundle olabilir; Google Play'e yüklemek için uygun imzalama yapılandırması gerekir.

Not: Three.js modülü CDN'den yüklendiği için oyun ilk açılışta internet bağlantısı gerektirir.