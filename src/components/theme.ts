import type { ThemeConfig } from "antd";

export const palette = {
  ink: "#1F2933",
  inkMuted: "#5B6776",
  rule: "#DFE4EA",
  ruleSoft: "#EDF0F3",
  surface: "#FFFFFF",
  surfaceSunken: "#F6F7F9",
  brand: "#0B7A4B",
  brandSoft: "#E3F3EA",
  danger: "#C2412D",
};

export const theme: ThemeConfig = {
  cssVar: { key: "webchat" },
  hashed: false,
  token: {
    colorPrimary: palette.brand,
    colorLink: palette.brand,
    colorText: palette.ink,
    colorTextSecondary: palette.inkMuted,
    colorBorder: palette.rule,
    colorBorderSecondary: palette.ruleSoft,
    colorBgLayout: palette.surfaceSunken,
    colorError: palette.danger,
    fontFamily: "var(--font-plex), system-ui, sans-serif",
    fontSize: 14,
    borderRadius: 6,
    borderRadiusLG: 10,
    controlHeight: 36,
    boxShadowSecondary: "0 6px 24px rgba(31, 41, 51, 0.12)",
    motionDurationMid: "0.16s",
  },
  components: {
    Button: { primaryShadow: "none", defaultShadow: "none" },
    Segmented: { itemSelectedBg: palette.surface, trackBg: palette.ruleSoft },
    Input: { activeShadow: `0 0 0 2px ${palette.brandSoft}` },
  },
};
