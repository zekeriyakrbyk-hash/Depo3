# NovaForge imzalama klasörü

Bu klasör yalnızca imzalama sürecine ilişkin güvenli kullanım notlarını barındırır.

- Gerçek keystore dosyasını buraya veya GitHub deposuna yüklemeyin.
- Yerel dosya adı: `novaforge-upload-key.jks`
- GitHub Actions, keystore'u `ANDROID_KEYSTORE_BASE64` Secret değerinden geçici çalışma alanına çıkarır.
- Diğer gerekli Secrets: `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- Alias: `novaforgeupload`

Keystore dosyasını ve parolaları ayrı, güvenli yedeklerde saklayın. Bu README'de gerçek parola veya anahtar bulunmaz.
