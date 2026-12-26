/**
 * [二期启用] Capacitor 6+ 原生 App 封装配置
 * 执行 `npx cap init` / `npx cap add ios` / `npx cap add android` 后直接读取此配置，
 * 将 frontend/dist 静态产物打包为原生 iOS / Android App。
 */
export interface CafeAtlasCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime: boolean;
  server: {
    androidScheme: string;
    iosScheme: string;
    cleartext: boolean;
  };
  ios: {
    contentInset: string;
  };
  android: {
    allowMixedContent: boolean;
  };
}

const config: CafeAtlasCapacitorConfig = {
  appId: 'com.singularityforge.cafeatlas',
  appName: '咖星图',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
    cleartext: false,
  },
  ios: {
    contentInset: 'never',
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
