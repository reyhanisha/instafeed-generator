import { studioDb } from '../db/studioDb';
import type {
  BackdropGradientStyle,
  EngineType,
  ProjectFormat,
  PromptHistoryRecord,
  ThemePlugin,
} from '../types/studio';
import { BACKDROP_GRADIENT_STYLES } from './romanticProps';

export type ArtDirectionPreset =
  | 'romantic-blue-white-poster'
  | 'full-bleed-pixel-mist'
  | 'fresh-blue-pixel-couple'
  | 'fresh-blue-scrapbook'
  | 'swiss-editorial'
  | 'japanese-zine'
  | 'risograph'
  | 'film-contact-sheet'
  | 'warm-minimalist'
  | 'custom';

export interface PromptTextFieldSpec {
  id: string;
  label: string;
  defaultValue: string;
}

export interface ExistingThemeSummary {
  id: string;
  name: string;
  format: ProjectFormat;
  engine: EngineType;
  defaultTopColor: string;
  defaultBottomColor: string;
  slotCount: number;
  slotLabels: string[];
  hasTextFields: boolean;
}

export type ReferenceCopyFocus = 'layout' | 'frame' | 'typography' | 'decor';

export interface PromptFormData {
  themeName: string;
  themeId: string;
  format?: ProjectFormat;
  engine: EngineType;
  artDirection: ArtDirectionPreset;
  seamTopColor: string;
  seamBottomColor: string;
  backdropStyle?: BackdropGradientStyle;
  slotCount: number;
  slotStyleNotes: string;
  noTextMode?: boolean;
  textFields: PromptTextFieldSpec[];
  includeExistingThemes?: boolean;
  selectedAssetIds: string[];
  selectedFonts: string[];
  extraNotes: string;
  externalImageMode?: boolean;
  referenceCopyFocus?: ReferenceCopyFocus[];
  referenceImageNotes?: string;
}

export const ART_DIRECTION_PRESETS: {
  id: ArtDirectionPreset;
  label: string;
  summary: string;
}[] = [
  {
    id: 'romantic-blue-white-poster',
    label: 'Full-Bleed Awan & Shape Overlay (Minim Teks)',
    summary:
      'Foto 100% penuh kanvas (full-bleed) TANPA kotak frame, tepi atas/bawah ditutup elemen awan realistis lembut, gradasi warna seam menutup penuh, serta shape lengkung/cahaya dengan 0–1 teks opsional singkat.',
  },
  {
    id: 'full-bleed-pixel-mist',
    label: 'Full-Bleed Foto Penuh + Mist',
    summary:
      'Foto mengisi 100% kanvas (full-bleed) tanpa kotak card tebal; tepi atas & bawah memudar halus mengikuti seamTop/seamBottom agar nyambung di grid IG, dibingkai garis hairline tipis & stiker pixel lucu di tepi.',
  },
  {
    id: 'fresh-blue-pixel-couple',
    label: 'Fresh Blue Pixel Couple',
    summary:
      'Nuansa biru segar romantis (azure/cobalt/sky), tanpa kata-kata di kanvas, dihias elemen pixel-art lucu & custom, ruang napas lega, modern dan playful.',
  },
  {
    id: 'fresh-blue-scrapbook',
    label: 'Fresh Blue Scrapbook',
    summary:
      'Kolase biru cerah modern dengan polaroid, prangko, selotip washi/pixel, dan frame organik tanpa kesan kaku.',
  },
  {
    id: 'swiss-editorial',
    label: 'Swiss Editorial',
    summary: 'Grid tipografi tegas, garis hairline tipis, hierarki judul besar kontras dengan metadata monospace.',
  },
  {
    id: 'japanese-zine',
    label: 'Japanese Zine',
    summary: 'Kolase organik asimetris, ruang napas lega, catatan pinggir kecil, dan aksen warna vermilion/ink.',
  },
  {
    id: 'risograph',
    label: 'Risograph Print',
    summary: 'Tekstur cetak dua-tinta (duotone), bentuk mask gelombang/prangko, dan kontras tinta hangat.',
  },
  {
    id: 'film-contact-sheet',
    label: 'Film Contact Sheet',
    summary: 'Bingkai film 35mm, penomoran frame monospace, latar arsip gelap/krem, dan margin rapi.',
  },
  {
    id: 'warm-minimalist',
    label: 'Warm Minimalist',
    summary: 'Palet kertas hangat, komposisi tenang dengan >40% whitespace, dan fokus penuh pada 1-2 foto utama.',
  },
  {
    id: 'custom',
    label: 'Custom Direction',
    summary: 'Mengikuti deskripsi gaya kustom pada catatan tambahan.',
  },
];

export function sanitizeThemeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return cleaned || `custom-theme-${Date.now()}`;
}

export function summarizeRegisteredThemes(themes: ThemePlugin[]): ExistingThemeSummary[] {
  return themes.map((theme) => ({
    id: theme.id,
    name: theme.name,
    format: theme.format ?? 'grid3',
    engine: theme.engine,
    defaultTopColor: theme.defaultTopColor,
    defaultBottomColor: theme.defaultBottomColor,
    slotCount: theme.slots.length,
    slotLabels: theme.slots.map((s) => s.label),
    hasTextFields: theme.fields.length > 0,
  }));
}

function getFormatPromptDescription(format: ProjectFormat): string {
  switch (format) {
    case 'single':
      return '1080 × 1350 px (Single Post Instagram 4:5)';
    case 'grid2':
      return '2160 × 1350 px (2-Slide Seamless Carousel — Slide 1 Kiri 0–1080, Slide 2 Kanan 1080–2160; buat elemen penghubung melintasi x = 1080 agar swipe terasa nyambung)';
    case 'grid6':
      return '3240 × 2700 px (6-Grid Puzzle Feed 3 kolom × 2 baris; baris atas y = 0–1350, baris bawah y = 1350–2700; pastikan tiap kotak 1080×1350 seimbang sekaligus membentuk kesatuan puzzle)';
    case 'grid3':
    default:
      return '3240 × 1350 px (3 grid: Kiri 0–1080, Tengah 1080–2160, Kanan 2160–3240)';
  }
}

function getFormatShortLabel(format: ProjectFormat): string {
  switch (format) {
    case 'single':
      return '4:5 Single';
    case 'grid2':
      return '2-Slide';
    case 'grid6':
      return '6-Grid (3×2)';
    case 'grid3':
    default:
      return '3-Grid';
  }
}

export function buildThemePrompt(
  form: PromptFormData,
  existingThemes: ExistingThemeSummary[] = []
): string {
  const preset =
    ART_DIRECTION_PRESETS.find((p) => p.id === form.artDirection) ??
    ART_DIRECTION_PRESETS[0];

  const themeId = sanitizeThemeId(form.themeId || form.themeName);
  const themeName = form.themeName.trim() || 'Custom Editorial Theme';
  const format: ProjectFormat = form.format ?? 'grid3';
  const backdropStyle: BackdropGradientStyle = form.backdropStyle ?? 'vertical-smooth';
  const backdropMeta =
    BACKDROP_GRADIENT_STYLES.find((g) => g.id === backdropStyle) ?? BACKDROP_GRADIENT_STYLES[0];
  const isZeroText = form.noTextMode === true || form.textFields.length === 0;

  const canvasDescription = getFormatPromptDescription(format);

  const slotsArray = Array.from({ length: Math.max(1, Math.min(6, form.slotCount || 3)) }, (_, i) => {
    const id = i === 0 ? 'main_photo' : `photo_${i + 1}`;
    const label = i === 0 ? 'Foto Utama' : `Foto ${i + 1}`;
    return `    { id: '${id}', label: '${label}', required: ${i === 0 ? 'true' : 'false'} }`;
  }).join(',\n');

  const fieldsArray = isZeroText
    ? ''
    : form.textFields
        .map(
          (f) =>
            `    { id: '${f.id.trim() || 'title'}', label: '${f.label.trim() || 'Judul'}', default: '${(f.defaultValue || '').replace(/'/g, "\\'")}' }`
        )
        .join(',\n');

  const fontsSection = isZeroText
    ? 'TANPA TEKS (ZERO TEXT): Jangan merender teks atau memanggil drawEditorialText pada kanvas; biarkan fields: [] agar fokus penuh pada foto & elemen pixel-art.'
    : form.selectedFonts.length > 0
      ? `Gunakan HANYA font berikut yang sudah tersedia di aplikasi:\n${form.selectedFonts.map((f) => `- ${f}`).join('\n')}`
      : `Gunakan font aman (Georgia, Inter, ui-monospace) dan cantumkan rekomendasi nama font spesifik di komentar kode bagian atas agar pengguna bisa mengimpornya ke Font Manager.`;

  const assetsSection =
    form.selectedAssetIds.length > 0
      ? `Aset lokal yang BOLEH dipanggil via helpers.drawAsset(layer, { assetId, x, y, width, height }):\n${form.selectedAssetIds.map((id) => `- '${id}'`).join('\n')}`
      : `Tidak ada aset gambar eksternal khusus; manfaatkan helpers.drawPixelSprite(...) dan helpers.drawCustomPixelGrid(...) untuk membuat hiasan visual/pixel-art yang lucu.`;

  const existingThemesSection =
    form.includeExistingThemes !== false && existingThemes.length > 0
      ? `\n=== TEMA YANG SUDAH ADA DI SISTEM (REFERENSI HARMONI & WAJIB BERBEDA) ===\nDaftar tema yang sudah terpasang di IG Memory Studio saat ini:\n${existingThemes
          .map(
            (t, idx) =>
              `${idx + 1}. [${t.id}] "${t.name}" · ${getFormatShortLabel(t.format)} (${t.engine.toUpperCase()}) · ${t.slotCount} slot (${t.slotLabels.join(', ') || 'tanpa label'}) · Tone ${t.defaultTopColor} → ${t.defaultBottomColor} · ${t.hasTextFields ? 'Dengan teks' : 'Tanpa teks'}`
          )
          .join('\n')}\n\nATURAN KEUNIKAN (ANTI-DUPLIKAT):\n- DILARANG menggunakan ulang ID yang sudah ada di daftar di atas.\n- DILARANG menyalin mentah komposisi atau susunan slot foto yang sama dengan tema-tema di atas.\n- Jaga keserasian keluarga warna & estetika agar menyatu di feed (khususnya tone segar biru jika memakai palet biru), NAMUN ciptakan variasi layout, kombinasi maskShape ("rect", "arch", "wave", "torn", "stamp", "pill", "scallop", "blob"), serta ikon pixel-art custom BARU via helpers.drawCustomPixelGrid(...) agar hasilnya terasa segar dan lebih unik.\n`
      : '';

  const zeroTextRule = isZeroText
    ? `\n5. TANPA KATA-KATA (ZERO TEXT):\n   - DILARANG menggambar judul, tanggal, quote, atau label teks di kanvas (set \`fields: []\` dan \`placeholderLabel: ''\`).\n   - Ganti seluruh hiasan tulisan dengan elemen visual lucu seperti pixel-art (\`helpers.drawPixelSprite\` / \`helpers.drawCustomPixelGrid\`), selotip pixel (\`helpers.drawPixelWashiStrip\`), sudut pixel (\`helpers.drawPixelCornerAccents\`), atau bentuk grafis Konva yang manis.`
    : '';

  const fieldsBlock = isZeroText
    ? `  fields: [],`
    : `  fields: [\n${fieldsArray}\n  ],`;

  const isFullBleed = form.artDirection === 'full-bleed-pixel-mist';
  const isRomanticBluePoster = form.artDirection === 'romantic-blue-white-poster';
  const isExternalRef = form.externalImageMode === true;
  const copyFocusList = form.referenceCopyFocus?.length
    ? form.referenceCopyFocus
    : (['layout', 'frame', 'decor'] as ReferenceCopyFocus[]);

  const focusLabelMap: Record<ReferenceCopyFocus, string> = {
    layout: 'Tata letak, proporsi slot foto (full-bleed/kolase/grid), & sudut kemiringan komposisi pada gambar referensi',
    frame: 'Bentuk bingkai, garis border/hairline, sudut rounded/masking, washi tape, & pembatas visual pada gambar',
    typography: 'Posisi, hirarki, ukuran relatif, & gaya penempatan teks/judul dari gambar referensi',
    decor: 'Elemen dekoratif, ikon, stiker, & aksen grafis pada gambar (terjemahkan ke drawCustomPixelGrid / drawPixelSprite / Konva Path/Shape agar 100% offline)',
  };

  const externalReferenceSection = isExternalRef
    ? `\n=== MODE REFERENSI GAMBAR EKSTERNAL (GAMBAR TERLAMPIR) ===
Saya melampirkan GAMBAR REFERENSI bersama prompt ini. Analisa gambar tersebut secara visual lalu ubah konsepnya menjadi plugin kode JavaScript tema "IG Memory Studio".
1. ASPEK GAMBAR YANG HARUS DITERJEMAHKAN KE KONVA/THREE.JS:
${copyFocusList.map((k) => `   - ${focusLabelMap[k]}`).join('\n')}
2. PENYESUAIAN TONE WARNA WAJIB (OVERRIDE WARNA GAMBAR):
   - ABAIKAN warna latar/palet asli gambar referensi jika berbeda dari tone saya.
   - WAJIB ganti dan adaptasikan nuansa warna desain ke palet IG saya: Seam Atas "${form.seamTopColor}" → Seam Bawah "${form.seamBottomColor}" dengan gaya gradasi "${backdropMeta.label}" (\`defaultBackdropStyle: '${backdropStyle}'\`), sehingga meskipun meniru struktur gambar referensi, warna tetap menyatu mulus dengan feed Instagram saya.
3. KESESUAIAN KONTRAK SISTEM:
   - Semua aset/dekorasi gambar referensi HARUS dibangun murni via API Konva (\`helpers.*\`, \`drawCustomPixelGrid\`, \`window.Konva\`) tanpa URL gambar eksternal agar tetap jalan 100% offline di APK Android.
${form.referenceImageNotes?.trim() ? `4. ARAHAN KHUSUS GAMBAR REFERENSI:\n   ${form.referenceImageNotes.trim()}\n` : ''}`
    : '';

  const compositionRule = isFullBleed
    ? `2. COMPOSITION RULES (FULL-BLEED SEAMLESS MODE):
   - Gambar slot foto utama penuh kanvas (\`x: 0, y: 0, width, height\`) pada layer foto TANPA kotak card opak atau polaroid yang mengecilkan foto.
   - Tambahkan \`overlayLayer\` dengan \`listening: false\` di atas foto (agar foto tetap bisa diklik/geser) berisi: (a) gradasi kabut tipis dari \`seamTop.color\` (alpha 0.85 → 0 di ~22% tinggi atas) & \`seamBottom.color\` (alpha 0.9 → 0 di ~25% tinggi bawah), (b) garis bingkai hairline putih tipis + \`drawPixelCornerAccents\`, dan (c) elemen pixel-art di area tepi agar bagian tengah wajah/subjek tetap bersih.`
    : isRomanticBluePoster
      ? `2. COMPOSITION RULES (FULL-BLEED + AWAN & SHAPE OVERLAY):
   - WAJIB menggambar slot foto utama 100% penuh kanvas (\`x: 0, y: 0, width, height\`) TANPA mengecilkannya ke dalam kotak card atau bingkai polaroid.
   - Tambahkan \`overlayLayer\` dengan \`listening: false\` di atas foto yang BENAR-BENAR menutup pinggir atas/bawah foto dengan: (a) gradasi warna opaque-to-transparent tebal dari \`seamTop.color\` & \`seamBottom.color\` (alpha ~0.95 → 0), (b) gumpalan awan volumetrik lembut dari tumpukan radial circle atau shape lengkung organik (\`Konva.Line\` closed smooth bezier), serta (c) sorot cahaya/aksen halus tanpa menutupi wajah di tengah.
   - DILARANG menaruh kotak checklist, bullet info, atau paragraf ramai; maksimal 0–1 teks opsional singkat.`
      : isExternalRef
        ? `2. COMPOSITION RULES (ADAPTASI REFERENSI GAMBAR):
   - Ikuti struktur komposisi & proporsi ruang dari gambar referensi yang dilampirkan (baik gaya penuh/full-bleed maupun framing terpusat/kolase), tetap jaga kerapian agar foto utama pengguna terlihat jelas.`
        : `2. COMPOSITION RULES:
   - Wajib menerapkan komposisi asimetris atau rule of thirds di kanvas ${canvasDescription}.
   - Pertahankan minimal 30–40% ruang kosong (whitespace) agar feed terlihat seperti majalah/galeri, bukan poster penuh sesak.`;

  return `Buatkan 1 file plugin tema JavaScript (.js) siap pakai untuk aplikasi "IG Memory Studio" dengan spesifikasi berikut:
${externalReferenceSection}
=== KONSEP DESAIN ===
- Nama Tema: "${themeName}"
- ID Tema: "${themeId}"
- Format Kanvas: "${format}" (${canvasDescription})
- Engine: "${form.engine}"
- Arah Seni (${preset.label}): ${preset.summary}
- Warna Seam Atas (defaultTopColor): "${form.seamTopColor}"
- Warna Seam Bawah (defaultBottomColor): "${form.seamBottomColor}"
- Pola / Efek Gradasi (defaultBackdropStyle): "${backdropStyle}" (${backdropMeta.label} — ${backdropMeta.shortDesc})
- Jumlah Slot Foto: ${form.slotCount}
- Gaya Frame & Mask Foto: ${form.slotStyleNotes || 'Gunakan kombinasi maskShape ("rect", "arch", "wave", "torn", "stamp", "pill", "scallop", "blob") atau clipPathData sesuai arah seni.'}
${form.extraNotes ? `- Catatan Tambahan: ${form.extraNotes}` : ''}${existingThemesSection}
=== ANTI-AI SLOP RULESET (WAJIB DIPATUHI) ===
1. NEGATIVE RULES:
   - DILARANG menggunakan gradasi ungu-biru neon generik.
   - DILARANG menaruh semua elemen rata tengah simetris secara kaku.
   - DILARANG memakai drop shadow hitam pekat atau taburan bintang/stiker acak di setiap sudut.
${compositionRule}
3. COLOR DISCIPLINE:
   - Gunakan maksimal 2 warna dominan + 1 warna aksen tipis yang menyatu mulus dengan seamTop ("${form.seamTopColor}") dan seamBottom ("${form.seamBottomColor}"), termasuk paduan harmonis berbasis biru (seperti biru + pink muda pastel, biru + hijau toska/mint, atau biru + soft lilac).
4. TYPOGRAPHY:
   - ${fontsSection}${zeroTextRule}

=== ASET LOKAL ===
${assetsSection}

=== KONTRAK TEKNIS PLUGIN (WAJIB PERSIS) ===
- Output harus berupa kode JavaScript valid yang memanggil \`window.ThemeRegistry.register({...})\` tanpa import/export ES module.
${
  form.engine === '3d'
    ? `- \`window.THREE\` (Three.js) sudah tersedia secara global.
- Di \`renderBanner(scene, { width, height, photos, texts, seamTop, seamBottom, helpers, threeHelpers })\`:
  - \`scene\` adalah \`THREE.Scene\`.
  - Gunakan \`threeHelpers.createPhotoFrame3D({ id, width, height, position: [x, y, z], rotation: [rx, ry, rz], frameColor })\` untuk membuat frame foto 3D interaktif.
  - Gunakan \`await threeHelpers.loadModel(assetId)\` jika ingin memuat model \`.glb\` dari Asset Library.`
    : `- \`window.Konva\` sudah tersedia secara global.
- Gunakan \`helpers\` yang dikirim ke \`renderBanner(stage, { width, height, photos, texts, seamTop, seamBottom, helpers })\` & \`renderSlide(stage, { width, height, photo, seamColor, helpers })\`:
  - \`helpers.drawRomanticBackdrop(layer, width, height, seamTop.color, seamBottom.color, { spotlightX, spotlightY, gradientStyle: '${backdropStyle}' })\` -> latar gradasi dengan 7 pilihan pola (\`'vertical-smooth' | 'diagonal-aurora' | 'mesh-dreamy' | 'radial-halo' | 'tri-horizon' | 'pastel-grid' | 'film-grain'\`); bila \`gradientStyle\` tidak dikunci, otomatis mengikuti pilihan user di Setup/Kanvas.
  - \`helpers.drawPhotoSlot(layer, { id, x, y, width, height, maskShape, cornerRadius, rotation, placeholderLabel: '' })\` -> mengembalikan Konva.Group interaktif.
  - \`helpers.drawRomanticPolaroid(layer, { slotId, x, y, width, height, rotation, tapeColor, placeholderLabel: '' })\` -> kartu polaroid siap pakai.
  - \`helpers.drawModernNoteCard(layer, x, y, width, height, rotation)\` -> kartu catatan/stationery lembut.
  - \`helpers.drawLife4CutStrip(layer, { slotIds: [id1, id2, id3], x, y, width, height, rotation, stripColor, footerLabel: '♡  ✦  ♡', tapeColor })\` -> strip photobooth 3 pose.
  - \`helpers.drawPixelSprite(layer, 'heart'|'cloud'|'sparkle'|'camera'|'flower'|'bow'|'star'|'envelope', { x, y, pixelSize, rotation })\` -> ikon pixel-art bawaan.
  - \`helpers.drawCustomPixelGrid(layer, { grid: ['..oo..', ...], palette: { o: '#1E3A8A', ... }, x, y, pixelSize, rotation })\` -> WAJIB dipakai untuk membuat minimal 1-2 ikon pixel-art BARU yang unik di luar 8 sprite bawaan!
  - \`helpers.drawPixelCornerAccents(layer, width, height, { primaryColor, secondaryColor, inset, pixelSize })\` -> aksen sudut pixel-art.
  - \`helpers.drawPixelWashiStrip(layer, { x, y, cols, rows, pixelSize, rotation, colorA, colorB })\` -> selotip kotak-kotak pixel.
  - \`helpers.drawEditorialText(layer, { id, text, x, y, width, fontSize, fontFamily, fontStyle, fill, align, letterSpacing, lineHeight })\`
  - \`helpers.drawFrameOverlay(layer, { x, y, width, height, style: 'hairline'|'double'|'corners'|'film', strokeColor, strokeWidth })\`
  - \`helpers.drawAsset(layer, { assetId, x, y, width, height, rotation, opacity })\`
  - \`helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom)\` (opsional jika ingin transisi seam eksplisit di layer atas).
- Jangan lupa \`stage.add(bgLayer); stage.add(contentLayer);\` (dan \`seamLayer\` bila dipakai) serta kembalikan array node interaktif.`
}

Template struktur wajib:
\`\`\`javascript
window.ThemeRegistry.register({
  id: '${themeId}',
  name: '${themeName}',
  engine: '${form.engine}',
  format: '${format}',
  defaultTopColor: '${form.seamTopColor}',
  defaultBottomColor: '${form.seamBottomColor}',
  defaultBackdropStyle: '${backdropStyle}',
  slots: [
${slotsArray}
  ],
${fieldsBlock}
  renderBanner(stage, { width, height, photos, texts, seamTop, seamBottom, helpers }) {
    const bgLayer = new window.Konva.Layer({ name: 'background' });
    const contentLayer = new window.Konva.Layer({ name: 'content' });
    const seamLayer = new window.Konva.Layer({ name: 'seam', listening: false });

    // Implementasi latar, slot foto, elemen pixel-art custom, dan helpers.drawSeam(...) bila perlu

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);
    return [];
  },
  renderSlide(stage, { width, height, photo, seamColor, seamTop, seamBottom, helpers }) {
    const layer = new window.Konva.Layer();
    // WAJIB SERASI DENGAN COVER BANNER:
    // 1. Gunakan seamTop?.color ?? seamColor & seamBottom?.color ?? '${form.seamBottomColor}' pada helpers.drawRomanticBackdrop
    // 2. Gambar ulang corner accents, border/frame utama, maskShape, washi strip, dan motif/custom pixel-art yang SAMA dengan renderBanner
    // 3. Wajib sediakan 1 slot foto interaktif id: 'slide_photo' dan kembalikan [slotNode]
    helpers.drawRomanticBackdrop(
      layer,
      width,
      height,
      seamTop?.color ?? seamColor,
      seamBottom?.color ?? '${form.seamBottomColor}',
      { spotlightX: 0.5, spotlightY: 0.48 }
    );
    helpers.drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#1D4ED8',
      secondaryColor: '#FFFFFF',
      inset: 42,
      pixelSize: 7,
    });
    const slideNode = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: 118,
      y: 168,
      width: width - 236,
      height: height - 356,
      maskShape: 'arch', // sesuaikan maskShape & bingkai dengan renderBanner tema ini
      placeholderLabel: '',
    });
    // Tambahkan washi strip, frame overlay, & ikon pixel/custom yang sama persis gaya renderBanner!
    stage.add(layer);
    return [slideNode];
  }
});
\`\`\`

Berikan HANYA kode JavaScript lengkap siap tempel tanpa placeholder "TODO".`;
}

export async function listPromptHistory(): Promise<PromptHistoryRecord[]> {
  return studioDb.promptHistory.orderBy('updatedAt').reverse().toArray();
}

export async function savePromptHistory(
  formData: PromptFormData,
  generatedPrompt: string,
  existingId?: number
): Promise<number> {
  const now = Date.now();
  if (typeof existingId === 'number') {
    await studioDb.promptHistory.update(existingId, {
      name: formData.themeName.trim() || 'Konsep Tanpa Nama',
      engine: formData.engine,
      formData: formData as unknown as Record<string, unknown>,
      generatedPrompt,
      updatedAt: now,
    });
    return existingId;
  }

  return studioDb.promptHistory.add({
    name: formData.themeName.trim() || 'Konsep Tanpa Nama',
    engine: formData.engine,
    formData: formData as unknown as Record<string, unknown>,
    generatedPrompt,
    createdAt: now,
    updatedAt: now,
  });
}

export async function deletePromptHistory(id: number): Promise<void> {
  await studioDb.promptHistory.delete(id);
}
