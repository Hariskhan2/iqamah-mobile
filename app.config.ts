import { ConfigContext, ExpoConfig } from 'expo/config';

const googleIosUrlScheme =
  process.env.GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.placeholder';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Iqamah',
  slug: 'iqamah',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/brand/icon-1024.png',
  scheme: 'iqamah',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.iqamah.app',
    usesAppleSignIn: true,
    entitlements: {
      'com.apple.security.application-groups': ['group.com.iqamah.app'],
    },
  },
  android: {
    package: 'com.iqamah.app',
    predictiveBackGestureEnabled: false,
    permissions: [
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.RECEIVE_BOOT_COMPLETED',
    ],
    adaptiveIcon: {
      backgroundColor: '#0F4C45',
      foregroundImage: './assets/brand/adaptive-foreground.png',
      monochromeImage: './assets/brand/notification-glyph.png',
    },
  },
  web: {
    bundler: 'metro',
    output: 'server',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    '@bacons/apple-targets',
    './plugins/withIqamahWidget',
    'expo-dev-client',
    'expo-localization',
    'expo-sqlite',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Iqamah uses your location while the app is open to show nearby masjids.',
      },
    ],
    'expo-apple-authentication',
    '@maplibre/maplibre-react-native',
    [
      'expo-splash-screen',
      {
        image: './assets/brand/adaptive-foreground.png',
        resizeMode: 'contain',
        backgroundColor: '#0F4C45',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/brand/notification-glyph.png',
        color: '#0F4C45',
        sounds: ['./assets/sounds/azan.wav', './assets/sounds/azan_tone.wav', './assets/sounds/azan_soft.wav'],
      },
    ],
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: googleIosUrlScheme },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID,
    },
  },
});
