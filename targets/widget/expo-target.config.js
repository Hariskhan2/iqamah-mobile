/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = () => ({
  type: 'widget',
  name: 'IqamahWidget',
  displayName: 'Iqamah',
  bundleIdentifier: '.IqamahWidget',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit'],
  colors: {
    $accent: '#0F4C45',
    $widgetBackground: '#F6F4EE',
  },
  entitlements: {
    'com.apple.security.application-groups': ['group.com.iqamah.app'],
  },
});
