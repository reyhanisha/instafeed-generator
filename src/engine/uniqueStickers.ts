export interface UniqueStickerSpec {
  id: string;
  label: string;
  svg: string;
}

const wrapStickerSvg = (body: string, width = 256, height = 256): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`;

/**
 * Curated collection of non-pixel, die-cut, glassmorphic & atmospheric stickers
 * tailored for cohesive blue–white romantic feeds and full-bleed overlays.
 */
export const UNIQUE_ROMANTIC_STICKERS: UniqueStickerSpec[] = [
  {
    id: 'awan_fluffy_putih',
    label: 'Awan Fluffy Nyata',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="c_body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="68%" stop-color="#EFF6FF"/>
          <stop offset="100%" stop-color="#BFDBFE"/>
        </linearGradient>
        <radialGradient id="c_glow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#93C5FD" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="128" cy="146" rx="112" ry="52" fill="url(#c_glow)"/>
      <path d="M46 164 C24 164 16 142 30 124 C40 112 56 112 66 116 C70 86 96 68 124 74 C142 52 178 56 192 84 C218 82 238 104 232 132 C242 146 232 166 210 166 C166 174 88 174 46 164 Z"
        fill="url(#c_body)" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/>
      <path d="M78 104 C92 84 124 84 136 98" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
    `),
  },
  {
    id: 'awan_bulan_sabit',
    label: 'Awan & Bulan Sabit',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="m_gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FEF08A"/>
          <stop offset="100%" stop-color="#FACC15"/>
        </linearGradient>
        <linearGradient id="m_cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#DBEAFE"/>
        </linearGradient>
      </defs>
      <g stroke="#FFFFFF" stroke-width="10" stroke-linejoin="round" fill="#FFFFFF">
        <path d="M168 42 A54 54 0 1 0 218 112 A42 42 0 1 1 168 42 Z"/>
        <path d="M44 186 C26 186 20 164 34 150 C44 140 58 142 66 146 C72 118 100 104 126 112 C142 94 174 98 186 122 C210 122 224 144 214 168 C220 182 204 192 184 192 Z"/>
      </g>
      <path d="M168 42 A54 54 0 1 0 218 112 A42 42 0 1 1 168 42 Z" fill="url(#m_gold)" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M74 52 L78 64 L90 68 L78 72 L74 84 L70 72 L58 68 L70 64 Z" fill="#FDE047" stroke="#1E3A8A" stroke-width="3" stroke-linejoin="round"/>
      <path d="M44 186 C26 186 20 164 34 150 C44 140 58 142 66 146 C72 118 100 104 126 112 C142 94 174 98 186 122 C210 122 224 144 214 168 C220 182 204 192 184 192 Z"
        fill="url(#m_cloud)" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
    `),
  },
  {
    id: 'pita_satin_biru',
    label: 'Pita Coquette Azure',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="b_satin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#93C5FD"/>
          <stop offset="55%" stop-color="#3B82F6"/>
          <stop offset="100%" stop-color="#1D4ED8"/>
        </linearGradient>
      </defs>
      <g stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" fill="#FFFFFF">
        <path d="M126 124 C96 154 78 194 64 214 L92 198 L108 218 C114 186 120 156 128 134 Z"/>
        <path d="M130 124 C160 154 178 194 192 214 L164 198 L148 218 C142 186 136 156 128 134 Z"/>
        <path d="M120 116 C82 70 30 72 34 114 C38 152 88 152 120 124 Z"/>
        <path d="M136 116 C174 70 226 72 222 114 C218 152 168 152 136 124 Z"/>
      </g>
      <path d="M126 124 C96 154 78 194 64 214 L92 198 L108 218 C114 186 120 156 128 134 Z" fill="url(#b_satin)" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M130 124 C160 154 178 194 192 214 L164 198 L148 218 C142 186 136 156 128 134 Z" fill="url(#b_satin)" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M120 116 C82 70 30 72 34 114 C38 152 88 152 120 124 Z" fill="url(#b_satin)" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M136 116 C174 70 226 72 222 114 C218 152 168 152 136 124 Z" fill="url(#b_satin)" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="128" cy="120" rx="18" ry="15" fill="#DBEAFE" stroke="#1E3A8A" stroke-width="4"/>
      <path d="M56 104 C66 94 84 96 96 106" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
      <path d="M200 104 C190 94 172 96 160 106" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
    `),
  },
  {
    id: 'kaset_momen',
    label: 'Mini Kaset Momen',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="k_shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#DBEAFE"/>
          <stop offset="100%" stop-color="#60A5FA"/>
        </linearGradient>
      </defs>
      <rect x="20" y="54" width="216" height="148" rx="22" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="10"/>
      <rect x="24" y="58" width="208" height="140" rx="18" fill="url(#k_shell)" stroke="#1E3A8A" stroke-width="4.5"/>
      <rect x="42" y="74" width="172" height="72" rx="10" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="3.5"/>
      <rect x="42" y="74" width="172" height="18" rx="6" fill="#2563EB"/>
      <rect x="64" y="102" width="128" height="32" rx="16" fill="#1E3A8A"/>
      <circle cx="86" cy="118" r="10" fill="#FFFFFF"/>
      <circle cx="170" cy="118" r="10" fill="#FFFFFF"/>
      <rect x="108" y="109" width="40" height="18" rx="4" fill="#93C5FD"/>
      <path d="M62 198 L74 166 L182 166 L194 198 Z" fill="#EFF6FF" stroke="#1E3A8A" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="94" cy="182" r="5" fill="#1E3A8A"/>
      <circle cx="162" cy="182" r="5" fill="#1E3A8A"/>
      <path d="M128 176 C124 171 116 173 116 179 C116 184 128 191 128 191 C128 191 140 184 140 179 C140 173 132 171 128 176 Z" fill="#FB7185"/>
    `),
  },
  {
    id: 'tiket_kencan',
    label: 'Tiket Momen Berdua',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="t_bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#EFF6FF"/>
          <stop offset="100%" stop-color="#93C5FD"/>
        </linearGradient>
      </defs>
      <g transform="rotate(-7 128 128)">
        <path d="M26 74 H230 V106 A18 18 0 0 0 230 142 V174 H26 V142 A18 18 0 0 0 26 106 Z"
          fill="#FFFFFF" stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round"/>
        <path d="M26 74 H230 V106 A18 18 0 0 0 230 142 V174 H26 V142 A18 18 0 0 0 26 106 Z"
          fill="url(#t_bg)" stroke="#1E3A8A" stroke-width="4.5" stroke-linejoin="round"/>
        <line x1="168" y1="78" x2="168" y2="170" stroke="#1E3A8A" stroke-width="3" stroke-dasharray="6 6"/>
        <rect x="48" y="92" width="102" height="64" rx="10" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="3"/>
        <path d="M99 114 C94 106 81 108 81 118 C81 128 99 140 99 140 C99 140 117 128 117 118 C117 108 104 106 99 114 Z"
          fill="#FB7185" stroke="#1E3A8A" stroke-width="3"/>
        <rect x="182" y="96" width="10" height="56" rx="2" fill="#1E3A8A"/>
        <rect x="197" y="96" width="4" height="56" rx="2" fill="#1E3A8A"/>
        <rect x="206" y="96" width="8" height="56" rx="2" fill="#1E3A8A"/>
      </g>
    `),
  },
  {
    id: 'cangkir_kopi_duo',
    label: 'Dua Cangkir Kopi',
    svg: wrapStickerSvg(`
      <g stroke="#FFFFFF" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" fill="#FFFFFF">
        <path d="M44 134 H116 V176 C116 196 98 208 80 208 C62 208 44 196 44 176 Z"/>
        <path d="M140 134 H212 V176 C212 196 194 208 176 208 C158 208 140 196 140 176 Z"/>
        <path d="M116 144 C132 144 132 176 116 176"/>
        <path d="M212 144 C228 144 228 176 212 176"/>
      </g>
      <path d="M84 114 C74 96 96 86 84 68" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
      <path d="M172 114 C182 96 160 86 172 68" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
      <path d="M84 114 C74 96 96 86 84 68" fill="none" stroke="#93C5FD" stroke-width="5" stroke-linecap="round"/>
      <path d="M172 114 C182 96 160 86 172 68" fill="none" stroke="#93C5FD" stroke-width="5" stroke-linecap="round"/>
      <path d="M128 72 C122 62 110 64 110 74 C110 83 128 94 128 94 C128 94 146 83 146 74 C146 64 134 62 128 72 Z" fill="#FB7185" stroke="#1E3A8A" stroke-width="3.5"/>
      <path d="M116 144 C132 144 132 176 116 176" fill="none" stroke="#1E3A8A" stroke-width="4.5"/>
      <path d="M212 144 C228 144 228 176 212 176" fill="none" stroke="#1E3A8A" stroke-width="4.5"/>
      <path d="M44 134 H116 V176 C116 196 98 208 80 208 C62 208 44 196 44 176 Z" fill="#DBEAFE" stroke="#1E3A8A" stroke-width="4.5"/>
      <path d="M140 134 H212 V176 C212 196 194 208 176 208 C158 208 140 196 140 176 Z" fill="#3B82F6" stroke="#1E3A8A" stroke-width="4.5"/>
      <ellipse cx="80" cy="134" rx="36" ry="9" fill="#92400E" stroke="#1E3A8A" stroke-width="3.5"/>
      <ellipse cx="176" cy="134" rx="36" ry="9" fill="#92400E" stroke="#1E3A8A" stroke-width="3.5"/>
    `),
  },
  {
    id: 'kupu_hologram',
    label: 'Kupu-Kupu Azure',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="bf_wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#BAE6FD"/>
          <stop offset="50%" stop-color="#60A5FA"/>
          <stop offset="100%" stop-color="#C4B5FD"/>
        </linearGradient>
      </defs>
      <g transform="rotate(-10 128 128)">
        <g stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round" fill="#FFFFFF">
          <path d="M124 114 C94 52 34 46 36 96 C38 134 86 138 120 128 Z"/>
          <path d="M132 114 C162 52 222 46 220 96 C218 134 170 138 136 128 Z"/>
          <path d="M122 132 C84 140 52 170 68 198 C86 220 120 184 124 144 Z"/>
          <path d="M134 132 C172 140 204 170 188 198 C170 220 136 184 132 144 Z"/>
        </g>
        <path d="M124 114 C94 52 34 46 36 96 C38 134 86 138 120 128 Z" fill="url(#bf_wing)" stroke="#1E3A8A" stroke-width="4"/>
        <path d="M132 114 C162 52 222 46 220 96 C218 134 170 138 136 128 Z" fill="url(#bf_wing)" stroke="#1E3A8A" stroke-width="4"/>
        <path d="M122 132 C84 140 52 170 68 198 C86 220 120 184 124 144 Z" fill="url(#bf_wing)" stroke="#1E3A8A" stroke-width="4"/>
        <path d="M134 132 C172 140 204 170 188 198 C170 220 136 184 132 144 Z" fill="url(#bf_wing)" stroke="#1E3A8A" stroke-width="4"/>
        <circle cx="72" cy="96" r="10" fill="#FFFFFF" opacity="0.65"/>
        <circle cx="184" cy="96" r="10" fill="#FFFFFF" opacity="0.65"/>
        <rect x="122" y="88" width="12" height="84" rx="6" fill="#1E3A8A"/>
        <path d="M125 88 C118 68 106 60 98 62" fill="none" stroke="#1E3A8A" stroke-width="4" stroke-linecap="round"/>
        <path d="M131 88 C138 68 150 60 158 62" fill="none" stroke="#1E3A8A" stroke-width="4" stroke-linecap="round"/>
      </g>
    `),
  },
  {
    id: 'aura_blush_heart',
    label: 'Hati Jelly Glossy',
    svg: wrapStickerSvg(`
      <defs>
        <radialGradient id="jh_grad" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#FFF1F2"/>
          <stop offset="45%" stop-color="#FB7185"/>
          <stop offset="100%" stop-color="#2563EB"/>
        </radialGradient>
      </defs>
      <path d="M128 78 C108 40 42 42 36 96 C30 148 96 196 128 218 C160 196 226 148 220 96 C214 42 148 40 128 78 Z"
        fill="#FFFFFF" stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round"/>
      <path d="M128 78 C108 40 42 42 36 96 C30 148 96 196 128 218 C160 196 226 148 220 96 C214 42 148 40 128 78 Z"
        fill="url(#jh_grad)" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="82" cy="88" rx="18" ry="10" transform="rotate(-28 82 88)" fill="#FFFFFF" opacity="0.72"/>
      <circle cx="64" cy="108" r="5" fill="#FFFFFF" opacity="0.75"/>
    `),
  },
  {
    id: 'selotip_transparan_biru',
    label: 'Selotip Frosted Biru',
    svg: wrapStickerSvg(`
      <g transform="rotate(-8 128 128)">
        <path d="M26 88 L230 84 L224 104 L234 126 L224 148 L230 168 L26 172 L34 150 L22 128 L34 108 Z"
          fill="#93C5FD" fill-opacity="0.58" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>
        <line x1="46" y1="104" x2="210" y2="101" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
        <line x1="56" y1="154" x2="196" y2="152" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
      </g>
    `),
  },
  {
    id: 'musik_player_mini',
    label: 'Mini Player Lagu',
    svg: wrapStickerSvg(`
      <rect x="20" y="76" width="216" height="104" rx="28" fill="#FFFFFF" fill-opacity="0.92" stroke="#1E3A8A" stroke-width="4.5"/>
      <rect x="36" y="92" width="72" height="72" rx="16" fill="#3B82F6" stroke="#1E3A8A" stroke-width="3.5"/>
      <path d="M72 118 C67 110 56 112 56 121 C56 130 72 140 72 140 C72 140 88 130 88 121 C88 112 77 110 72 118 Z" fill="#FFFFFF"/>
      <rect x="122" y="102" width="90" height="8" rx="4" fill="#DBEAFE"/>
      <rect x="122" y="102" width="54" height="8" rx="4" fill="#2563EB"/>
      <circle cx="176" cy="106" r="6" fill="#1E3A8A"/>
      <path d="M164 130 L182 142 L164 154 Z" fill="#1E3A8A"/>
      <path d="M132 134 L144 142 L132 150 Z" fill="#93C5FD"/>
      <path d="M204 134 L192 142 L204 150 Z" fill="#93C5FD"/>
    `),
  },
  {
    id: 'kamera_pocket',
    label: 'Kamera Pocket Pastel',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="cam_body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EFF6FF"/>
          <stop offset="100%" stop-color="#93C5FD"/>
        </linearGradient>
      </defs>
      <rect x="24" y="64" width="208" height="132" rx="28" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="10"/>
      <rect x="48" y="48" width="44" height="22" rx="8" fill="#60A5FA" stroke="#1E3A8A" stroke-width="4"/>
      <rect x="28" y="68" width="200" height="124" rx="24" fill="url(#cam_body)" stroke="#1E3A8A" stroke-width="4.5"/>
      <rect x="28" y="102" width="200" height="58" fill="#3B82F6" fill-opacity="0.32"/>
      <circle cx="136" cy="130" r="44" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="4.5"/>
      <circle cx="136" cy="130" r="32" fill="#1E3A8A"/>
      <circle cx="136" cy="130" r="20" fill="#2563EB"/>
      <circle cx="126" cy="120" r="7" fill="#FFFFFF" opacity="0.8"/>
      <rect x="176" y="80" width="32" height="16" rx="6" fill="#FEF08A" stroke="#1E3A8A" stroke-width="3.5"/>
      <circle cx="58" cy="94" r="8" fill="#FB7185" stroke="#1E3A8A" stroke-width="3"/>
    `),
  },
  {
    id: 'stempel_pos_cinta',
    label: 'Stempel Pos Bulat',
    svg: wrapStickerSvg(`
      <g transform="rotate(-12 128 128)">
        <circle cx="128" cy="128" r="88" fill="#FFFFFF" fill-opacity="0.72" stroke="#1D4ED8" stroke-width="6"/>
        <circle cx="128" cy="128" r="72" fill="none" stroke="#1D4ED8" stroke-width="3" stroke-dasharray="10 6"/>
        <path d="M52 106 Q90 92 128 106 T204 106" fill="none" stroke="#3B82F6" stroke-width="4" stroke-linecap="round"/>
        <path d="M52 152 Q90 138 128 152 T204 152" fill="none" stroke="#3B82F6" stroke-width="4" stroke-linecap="round"/>
        <path d="M128 118 C122 108 108 110 108 121 C108 132 128 144 128 144 C128 144 148 132 148 121 C148 110 134 108 128 118 Z"
          fill="#2563EB"/>
      </g>
    `),
  },
  {
    id: 'bintang_jatuh_glow',
    label: 'Bintang Jatuh Glow',
    svg: wrapStickerSvg(`
      <defs>
        <linearGradient id="ss_tail" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#93C5FD" stop-opacity="0"/>
          <stop offset="60%" stop-color="#60A5FA" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#FEF08A" stop-opacity="0.95"/>
        </linearGradient>
      </defs>
      <path d="M24 206 Q96 144 176 76 Q116 148 44 218 Z" fill="url(#ss_tail)" stroke="#FFFFFF" stroke-width="3"/>
      <path d="M174 34 L186 64 L218 68 L194 88 L200 120 L174 104 L148 120 L154 88 L130 68 L162 64 Z"
        fill="#FDE047" stroke="#FFFFFF" stroke-width="8" stroke-linejoin="round"/>
      <path d="M174 34 L186 64 L218 68 L194 88 L200 120 L174 104 L148 120 L154 88 L130 68 L162 64 Z"
        fill="#FDE047" stroke="#1E3A8A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M104 94 L109 107 L122 112 L109 117 L104 130 L99 117 L86 112 L99 107 Z" fill="#FFFFFF" stroke="#2563EB" stroke-width="3"/>
    `),
  },
  {
    id: 'kilau_flare_putih',
    label: 'Kilau Cahaya Lens Flare',
    svg: wrapStickerSvg(`
      <defs>
        <radialGradient id="lf_core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1"/>
          <stop offset="42%" stop-color="#DBEAFE" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#93C5FD" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="128" cy="128" r="108" fill="url(#lf_core)"/>
      <path d="M128 18 Q138 118 238 128 Q138 138 128 238 Q118 138 18 128 Q118 118 128 18 Z"
        fill="#FFFFFF" opacity="0.96"/>
      <path d="M128 66 Q134 122 190 128 Q134 134 128 190 Q122 134 66 128 Q122 122 128 66 Z"
        fill="#EFF6FF"/>
      <circle cx="128" cy="128" r="14" fill="#FFFFFF"/>
    `),
  },
];
