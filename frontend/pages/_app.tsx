import type { AppProps } from 'next/app';
import { AuthProvider } from '../context/AuthContext';
import { Toaster } from 'react-hot-toast';
import '../styles/globals.css';
import { RestaurantProvider, useRestaurant } from '../context/RestaurantContext';
import { useEffect } from 'react';
import dynamic from 'next/dynamic';

// Disable automatic static optimization
export const config = {
  unstable_runtimeJS: true,
  unstable_JsPreload: false
};

function App({ Component, pageProps }: AppProps) {
  const { currentRestaurantId } = useRestaurant();

  useEffect(() => {
    if (currentRestaurantId) {
      // Make API calls with currentRestaurantId
    }
  }, [currentRestaurantId]);

  return (
    <AuthProvider>
      <RestaurantProvider>
        <Component {...pageProps} />
      </RestaurantProvider>
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

// Disable SSR for the entire app
export default dynamic(() => Promise.resolve(App), {
  ssr: false
}); 