import { useRouter } from 'next/router';
import { api } from '../../utils/api';

const LoginForm = () => {
  const router = useRouter();

  const handleLogin = async (values: LoginFormValues) => {
    try {
      const response = await api.post('/auth/login', values);
      if (response.data.token) {
        // Store the token
        localStorage.setItem('token', response.data.token);
        
        // Fetch and set the first restaurant
        const restaurantsResponse = await api.get('/restaurants');
        if (restaurantsResponse.data && restaurantsResponse.data.length > 0) {
          localStorage.setItem('currentRestaurantId', restaurantsResponse.data[0].restaurant_id.toString());
        }

        // Redirect to dashboard
        router.push('/dashboard');
      }
    } catch (error) {
      // Handle error
    }
  };

  return (
    // Render your form here
  );
};

export default LoginForm; 