---
description: Defter UI demo ekranlarının tasarım ilkeleri, katalog kullanımı ve iş akışı denetimi
applyTo: 'apps/demo/src/**'
---

[Proje kurallarını](../../AGENTS.md) uygula. UI işlerinde [ekran tasarımı ve denetimi](../../.agents/skills/defter-ui-design/SKILL.md) adımlarını izle; ekran türüne göre [yerleşim kurallarını](../../README.md#demo-ekranlarının-tasarım-ilkeleri) seç.

Kullanıcı açıkça istemedikçe yeni bileşen veya varyant oluşturma. Örneğin cari adresi için yeni bir metin alanı yazmak yerine [katalogdaki örneği](../../apps/demo/src/catalog/examples/AutoGrowTextarea.tsx) kullan; sayfaya özel CSS ile kontrol görünümünü değiştirme.
