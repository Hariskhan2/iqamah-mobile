import { ConfigContext, ExpoConfig } from 'expo/config';

const googleIosUrlScheme =
  process.env.GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.placeholder';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Iqamah',
  slug: 'iqamah',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'iqamah',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.iqamah.app',
    usesAppleSignIn: true,
  },
  android: {
    package: 'com.iqamah.app',
    predictiveBackGestureEnabled: false,
    adaptiveIcon: {
      backgroundColor: '#0F4C45',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
  },
  web: {
    bundler: 'metro',
    output: 'server',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    'expo-localization',
    'expo-apple-authentication',
    '@maplibre/maplibre-react-native',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#0F4C45',
      },
    ],
    [
      'expo-notifications',
      {
        sounds: ['./assets/sounds/azan.wav'],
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
