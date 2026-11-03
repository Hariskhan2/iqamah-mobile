import { Redirect, type Href } from 'expo-router';

export default function PrivacyRedirect() {
  return <Redirect href={'/settings/privacy' as Href} />;
}
