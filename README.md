# CCM FleetManager Mobile

App Android (React Native CLI) para gestionar la flota del Colegio CCM. Replica las pantallas del cliente web `apps/client` con estética Stitch Dark y consume la misma API REST de Express.

- Plataforma: **sólo Android**
- Backend: `https://ccm-fleetmanager.onrender.com`
- Auth: Supabase Auth (mismo proyecto que el web; cada petición envía `Authorization: Bearer <access_token>`)
- React Native `0.87.1` · React `19.2.3` · JavaScript

---

## 1. Requisitos previos

| Requisito | Notas |
|---|---|
| Node.js 20+ | `node -v` |
| JDK 17 | Requerido por Gradle de RN 0.87. `java -version` |
| Android Studio | Con SDK Platform 34+ y Android SDK Build-Tools |
| Variable `ANDROID_HOME` | Apunta a `...\Android\Sdk` |
| Dispositivo o emulador | Con depuración USB activa (verificar con `adb devices`) |

> En PowerShell usá `npm.cmd` si `npm.ps1` está bloqueado por política de ejecución.

---

## 2. Configurar credenciales

```powershell
cd "ruta\del\repositorio"
Copy-Item src\config.example.js src\config.js
```

Editá `src/config.js` con tus valores:

| Variable | Origen |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API → `anon` / `publishable` key |
| `API_URL` | `https://ccm-fleetmanager.onrender.com` (o `http://10.0.2.2:4000` para probar contra un backend local desde el emulador Android) |

`src/config.js` está en `.gitignore`: no se sube a git. Sin ese archivo la app no arranca a propósito.

---

## 3. Instalar y ejecutar

```powershell
npm.cmd install

# Terminal 1: Metro bundler
npm.cmd run start

# Terminal 2: compilar e instalar en el dispositivo/emulador conectado
npm.cmd run android
```

La carpeta `android/` ya está incluida y no requiere recompilar Gradle al tocar sólo `src/`.

---

## 4. Estructura del proyecto

```
CCM-FleetManager-Mobile/
├── android/                        # Proyecto nativo Gradle (RN 0.87.1)
├── index.js                        # Punto de entrada → src/App
├── app.json                        # name debe coincidir con android/ (CCMFleetMobile)
├── package.json
├── babel.config.js
├── metro.config.js
└── src/
    ├── App.jsx                     # Auth global, sesión, idle timeout (1 h)
    ├── config.js                   # Credenciales (creado desde config.example.js)
    ├── config.example.js           # Plantilla versionada
    ├── theme.js                    # Paleta Stitch Dark + estilos compartidos
    ├── lib/
    │   ├── supabase.js             # Cliente con AsyncStorage
    │   ├── api.js                  # Llamadas REST (Fase 1 + Fase 2)
    │   └── useIdleTimeout.js       # Cierre de sesión por inactividad
    ├── components/
    │   ├── AccountMenu.jsx / AccountModal.jsx
    │   ├── Button.jsx / Card.jsx / Field.jsx / Modal.jsx / Pill.jsx / Select.jsx
    │   ├── HealthBadge.jsx         # Score de salud 0–100 (compacto y completo)
    │   └── VehiclePhase2Tabs.jsx   # Sub-pestañas Mantenimiento, Documentos y Kilometraje
    ├── screens/
    │   ├── AuthScreen.jsx          # Login / registro / recuperar contraseña
    │   ├── ResetPasswordScreen.jsx
    │   ├── HomeScreen.jsx          # Navegación inferior de 5 pestañas + modal días trabajados
    │   ├── VehiculosScreen.jsx     # Mi flota + KPIs de salud/alertas + detalle con 4 sub-pestañas
    │   ├── CargaCombustibleScreen.jsx  # Cargas individuales y por flota secuencial
    │   ├── AlertasScreen.jsx       # Centro de alertas unificado con filtros
    │   ├── ReportesScreen.jsx      # Costos combinados C$/km y compartir resumen / CSV
    │   └── CuentaScreen.jsx        # Perfil, cambio de contraseña y catálogos
    └── utils/format.js             # Fechas, rangos, semanas ISO, CSV y texto para compartir
```

---

## 5. Módulos y sin dependencias nativas nuevas

- **5 pestañas inferiores:** `Flota` · `Diesel` · `Alertas` (con badge numérico en vivo) · `Reportes` · `Cuenta`.
- **4 sub-pestañas en detalle de unidad:** `Combustible` · `Mantenimiento` (plantilla diésel 1 toque, rutinas e historial con reinicio automático) · `Documentos` (Nicaragua) · `Kilometraje` (editar/borrar con recálculo de cadena).
- **Adjuntos externos:** los comprobantes de servicio y documentos se abren con `Linking.openURL` (nativo de RN) para URLs `http://` o `https://`.
- **Reportes:** se exportan y comparten mediante `Share.share` (resumen legible y CSV), evitando librerías nativas de archivos o PDF.

---

## 6. Limitaciones conocidas

1. **Recuperación de contraseña por correo**: el enlace de Supabase abre en el navegador, no en la app. Para que el evento `PASSWORD_RECOVERY` llegue a la app hay que configurar deep linking (`AndroidManifest.xml` + Supabase Auth → URL Configuration).
2. **Sin iOS**: sólo se generó `android/`.
3. **Sin notificaciones push ni GPS**: alertas in-app dentro de la pestaña `Alertas`.
4. **Fechas en formularios**: se escriben en formato `AAAA-MM-DD` para no agregar dependencias nativas.

---

## 7. API consumida

Definida en `src/lib/api.js`:

| Grupo | Endpoints |
|---|---|
| Vehículos | `GET/POST /api/vehicles`, `PUT/DELETE /api/vehicles/:id`, `PATCH /api/vehicles/:id/status` |
| Kilometraje | `PUT /api/vehicles/:id/kilometraje`, `POST .../kilometraje/dias`, `GET .../historial-kilometraje`, `PUT/DELETE .../historial-kilometraje/:entryId` |
| Combustible | `GET/POST /api/combustible`, `PUT/DELETE /api/combustible/:id`, `GET /api/vehicles/:id/historial-combustible` |
| Mantenimiento | `GET /api/mantenimiento/plantilla`, `GET /api/vehicles/:id/mantenimiento`, `POST .../mantenimiento/planes`, `POST .../planes/plantilla`, `PUT/DELETE /api/mantenimiento/planes/:planId`, `POST /api/vehicles/:id/servicios`, `PUT/DELETE /api/servicios/:serviceId` |
| Documentos | `GET/POST /api/vehicles/:id/documentos`, `PUT/DELETE /api/documentos/:docId` |
| Alertas y Reportes | `GET /api/alertas`, `GET /api/reportes?from=&to=&vehicleId=&routeId=` |
| Catálogos | `GET/POST /api/conductores`, `PUT/DELETE /api/conductores/:id`, `GET/POST /api/rutas`, `PUT/DELETE /api/rutas/:id` |

Cada petición adjunta el `Authorization: Bearer <access_token>` de la sesión Supabase activa.
